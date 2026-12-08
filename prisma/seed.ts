import "dotenv/config";
import bcrypt from "bcryptjs";
import { ContentType } from "../src/generated/prisma/client";
import { prisma } from "../src/lib/prisma";
import {
  COLLECTIONS,
  DEMO_USER,
  SYSTEM_ITEM_TYPES,
  type SeedItem,
  type SystemTypeName,
} from "./seed-data";

type TypeIdMap = Record<SystemTypeName, string>;

// Postgres treats NULLs as distinct in unique indexes, so @@unique([name, userId])
// can't be used to upsert system types (userId = null). Find first, then create or update.
async function seedSystemItemTypes(): Promise<TypeIdMap> {
  const ids = {} as TypeIdMap;

  for (const type of SYSTEM_ITEM_TYPES) {
    const data = { ...type, isSystem: true };
    const existing = await prisma.itemType.findFirst({
      where: { name: type.name, userId: null },
    });
    const saved = existing
      ? await prisma.itemType.update({ where: { id: existing.id }, data })
      : await prisma.itemType.create({ data });
    ids[type.name] = saved.id;
  }

  console.log(`  ✔ ${SYSTEM_ITEM_TYPES.length} system item types`);
  return ids;
}

async function seedDemoUser() {
  const password = await bcrypt.hash(DEMO_USER.password, 12);
  const data = {
    name: DEMO_USER.name,
    password,
    isPro: DEMO_USER.isPro,
    emailVerified: new Date(),
  };

  const user = await prisma.user.upsert({
    where: { email: DEMO_USER.email },
    update: data,
    create: { email: DEMO_USER.email, ...data },
  });

  console.log(`  ✔ demo user ${user.email}`);
  return user;
}

function contentTypeFor(item: SeedItem): ContentType {
  if (item.type === "link") return ContentType.URL;
  if (item.type === "file" || item.type === "image") return ContentType.FILE;
  return ContentType.TEXT;
}

// Re-running the seed replaces the demo user's collections and items so nothing is duplicated.
async function seedCollections(userId: string, typeIds: TypeIdMap) {
  await prisma.item.deleteMany({ where: { userId } });
  await prisma.collection.deleteMany({ where: { userId } });

  for (const collection of COLLECTIONS) {
    await prisma.collection.create({
      data: {
        name: collection.name,
        description: collection.description,
        isFavorite: collection.isFavorite ?? false,
        userId,
        items: {
          create: collection.items.map(({ type, ...item }) => ({
            item: {
              create: {
                ...item,
                contentType: contentTypeFor({ type, ...item }),
                userId,
                itemTypeId: typeIds[type],
              },
            },
          })),
        },
      },
    });
    console.log(`  ✔ ${collection.name} (${collection.items.length} items)`);
  }
}

async function main() {
  console.log("Seeding database...");
  const typeIds = await seedSystemItemTypes();
  const user = await seedDemoUser();
  await seedCollections(user.id, typeIds);
  console.log("Seeding complete!");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
