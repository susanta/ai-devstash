import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma";
import { COLLECTIONS, DEMO_USER, SYSTEM_ITEM_TYPES } from "../prisma/seed-data";

interface TableRow {
  table_name: string;
}

const failures: string[] = [];

function check(ok: boolean, message: string) {
  console.log(`  ${ok ? "✔" : "✖"} ${message}`);
  if (!ok) failures.push(message);
}

function preview(text: string | null, max = 50) {
  if (!text) return "";
  const firstLine = text.split("\n")[0];
  return firstLine.length > max ? `${firstLine.slice(0, max - 1)}…` : firstLine;
}

async function testConnection() {
  console.log("\n▶ Connection");
  const [{ now }] = await prisma.$queryRaw<{ now: Date }[]>`SELECT NOW() AS now`;
  check(now instanceof Date, `Connected (server time: ${now.toISOString()})`);

  const tables = await prisma.$queryRaw<TableRow[]>`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema = 'public'
    ORDER BY table_name`;
  check(tables.length === 11, `${tables.length} tables: ${tables.map((t) => t.table_name).join(", ")}`);
}

async function testSystemTypes() {
  console.log("\n▶ System item types");
  const types = await prisma.itemType.findMany({
    where: { isSystem: true, userId: null },
    select: { name: true, icon: true, color: true },
    orderBy: { name: "asc" },
  });
  console.table(types);

  check(types.length === SYSTEM_ITEM_TYPES.length, `${types.length} system types (expected ${SYSTEM_ITEM_TYPES.length})`);
  for (const expected of SYSTEM_ITEM_TYPES) {
    const found = types.find((t) => t.name === expected.name);
    check(
      found?.icon === expected.icon && found?.color === expected.color,
      `${expected.name}: ${expected.icon} ${expected.color}`,
    );
  }
}

async function testDemoUser() {
  console.log("\n▶ Demo user");
  const user = await prisma.user.findUnique({ where: { email: DEMO_USER.email } });
  if (!user) {
    check(false, `${DEMO_USER.email} exists — run \`npm run db:seed\``);
    return null;
  }

  const hash = user.password ?? "";
  console.table([
    { name: user.name, email: user.email, isPro: user.isPro, emailVerified: user.emailVerified?.toISOString() },
  ]);
  check(user.name === DEMO_USER.name, `name is "${DEMO_USER.name}"`);
  check(user.isPro === DEMO_USER.isPro, `isPro is ${DEMO_USER.isPro}`);
  check(user.emailVerified !== null, "emailVerified is set");
  check(await bcrypt.compare(DEMO_USER.password, hash), "password matches bcrypt hash");
  check(hash !== "" && bcrypt.getRounds(hash) === 12, "hashed with 12 rounds");
  return user;
}

async function fetchDemoCollections(userId: string) {
  return prisma.collection.findMany({
    where: { userId },
    orderBy: { name: "asc" },
    include: {
      items: {
        orderBy: { item: { title: "asc" } },
        include: { item: { include: { itemType: true } } },
      },
    },
  });
}

async function testCollections(userId: string) {
  console.log("\n▶ Collections & items");
  const collections = await fetchDemoCollections(userId);
  check(collections.length === COLLECTIONS.length, `${collections.length} collections (expected ${COLLECTIONS.length})`);

  for (const expected of COLLECTIONS) {
    const collection = collections.find((c) => c.name === expected.name);
    if (!collection) {
      check(false, `collection "${expected.name}" exists`);
      continue;
    }

    console.log(`\n  📁 ${collection.name} — ${collection.description}${collection.isFavorite ? " ⭐" : ""}`);
    console.table(
      collection.items.map(({ item }) => ({
        type: item.itemType.name,
        title: item.title,
        contentType: item.contentType,
        language: item.language ?? "",
        value: item.url ?? preview(item.content),
        pinned: item.isPinned,
        favorite: item.isFavorite,
      })),
    );

    const actual = collection.items.map(({ item }) => `${item.itemType.name}:${item.title}`).sort();
    const wanted = expected.items.map((i) => `${i.type}:${i.title}`).sort();
    check(JSON.stringify(actual) === JSON.stringify(wanted), `${collection.name} has the expected ${wanted.length} items`);
  }
}

async function testItemContent(userId: string) {
  console.log("\n▶ Item content");
  const items = await prisma.item.findMany({ where: { userId }, include: { itemType: true } });

  const links = items.filter((i) => i.itemType.name === "link");
  const textItems = items.filter((i) => i.itemType.name !== "link");
  check(links.every((i) => i.contentType === "URL" && i.url?.startsWith("https://")), `${links.length} links have https URLs`);
  check(textItems.every((i) => i.contentType === "TEXT" && !!i.content), `${textItems.length} text items have content`);
  check(
    items.filter((i) => i.itemType.name === "snippet").every((i) => !!i.language),
    "all snippets have a language",
  );
}

async function testDashboardQueries(userId: string) {
  console.log("\n▶ Dashboard queries");
  const [pinned, favoriteItems, favoriteCollections, recent] = await Promise.all([
    prisma.item.findMany({ where: { userId, isPinned: true }, select: { title: true } }),
    prisma.item.count({ where: { userId, isFavorite: true } }),
    prisma.collection.count({ where: { userId, isFavorite: true } }),
    prisma.item.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { title: true, itemType: { select: { name: true } } },
    }),
  ]);

  check(pinned.length > 0, `${pinned.length} pinned items: ${pinned.map((p) => p.title).join(", ")}`);
  check(favoriteItems > 0, `${favoriteItems} favorite items`);
  check(favoriteCollections > 0, `${favoriteCollections} favorite collections`);
  check(recent.length === 10, `${recent.length} recent items fetched`);
}

async function main() {
  console.log("Testing database...");
  await testConnection();
  await testSystemTypes();

  const user = await testDemoUser();
  if (user) {
    await testCollections(user.id);
    await testItemContent(user.id);
    await testDashboardQueries(user.id);
  }

  if (failures.length > 0) {
    throw new Error(`${failures.length} check(s) failed:\n- ${failures.join("\n- ")}`);
  }
  console.log("\nAll database checks passed.");
}

main()
  .catch((error) => {
    console.error("\n✖ Database test failed:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
