/**
 * Deletes every user except the demo user, along with all of their content.
 *
 * Dry run (default, changes nothing):  npm run db:cleanup
 * Actually delete:                     npm run db:cleanup -- --confirm
 *
 * Deleting a user cascades (via the schema's onDelete: Cascade) to their items,
 * collections, item-collection links, custom item types, accounts, sessions and
 * refresh tokens. Verification and password reset tokens aren't linked by foreign
 * key, so they are removed by email. Tags left with no items afterwards are removed too.
 *
 * Users with a Stripe subscription are skipped: deleting them here wouldn't cancel the
 * subscription, so they'd keep being billed. Cancel it in Stripe (or delete the account
 * from Settings, which cancels it first), then run this again.
 *
 * Runs against whatever DATABASE_URL points to — check the host it prints.
 */
import "dotenv/config";
import { PASSWORD_RESET_IDENTIFIER_PREFIX } from "../src/lib/auth/constants";
import { prisma } from "../src/lib/prisma";
import { DEMO_USER } from "../prisma/seed-data";

const CONFIRM_FLAG = "--confirm";

function databaseHost(): string {
  try {
    return new URL(process.env.DATABASE_URL ?? "").host || "(unknown)";
  } catch {
    return "(unparseable DATABASE_URL)";
  }
}

async function getUsersToDelete(demoUserId: string) {
  return prisma.user.findMany({
    where: { id: { not: demoUserId } },
    select: {
      id: true,
      email: true,
      stripeSubscriptionId: true,
      _count: { select: { items: true, collections: true, itemTypes: true, accounts: true } },
    },
    orderBy: { createdAt: "asc" },
  });
}

async function main() {
  const confirmed = process.argv.includes(CONFIRM_FLAG);

  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to run with NODE_ENV=production");
  }

  console.log(`Database host: ${databaseHost()}`);
  console.log(`Keeping:       ${DEMO_USER.email}\n`);

  const demoUser = await prisma.user.findUnique({
    where: { email: DEMO_USER.email },
    select: { id: true },
  });
  if (!demoUser) {
    throw new Error(`Demo user ${DEMO_USER.email} not found; aborting so nothing is wiped by mistake`);
  }

  const candidates = await getUsersToDelete(demoUser.id);
  const subscribed = candidates.filter((user) => user.stripeSubscriptionId);
  const users = candidates.filter((user) => !user.stripeSubscriptionId);

  if (subscribed.length > 0) {
    console.log(`Skipping ${subscribed.length} user(s) with a Stripe subscription (cancel it in Stripe first):`);
    for (const { email, stripeSubscriptionId } of subscribed) {
      console.log(`  - ${email}  (subscription: ${stripeSubscriptionId})`);
    }
    console.log("");
  }

  if (users.length === 0) {
    console.log("Nothing to delete: no other users without a Stripe subscription.");
    return;
  }

  console.log(`Users to delete (${users.length}):`);
  for (const { email, _count } of users) {
    console.log(
      `  - ${email}  (items: ${_count.items}, collections: ${_count.collections}, ` +
        `custom types: ${_count.itemTypes}, accounts: ${_count.accounts})`,
    );
  }

  if (!confirmed) {
    console.log(`\nDry run only. Re-run with ${CONFIRM_FLAG} to delete these users and their content.`);
    return;
  }

  const ids = users.map((user) => user.id);
  const emails = users.map((user) => user.email);
  const tokenIdentifiers = [
    ...emails,
    ...emails.map((email) => `${PASSWORD_RESET_IDENTIFIER_PREFIX}${email}`),
  ];

  const [verificationTokens, deletedUsers, orphanTags] = await prisma.$transaction([
    prisma.verificationToken.deleteMany({ where: { identifier: { in: tokenIdentifiers } } }),
    prisma.user.deleteMany({ where: { id: { in: ids } } }),
    prisma.tag.deleteMany({ where: { items: { none: {} } } }),
  ]);

  console.log("\nDeleted:");
  console.log(`  users:               ${deletedUsers.count} (and their cascaded content)`);
  console.log(`  verification tokens: ${verificationTokens.count}`);
  console.log(`  orphaned tags:       ${orphanTags.count}`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
