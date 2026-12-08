import "dotenv/config";
import { prisma } from "../src/lib/prisma";

interface TableRow {
  table_name: string;
}

async function main() {
  console.log("Testing database connection...\n");

  const [{ now }] = await prisma.$queryRaw<{ now: Date }[]>`SELECT NOW() AS now`;
  console.log(`✔ Connected (server time: ${now.toISOString()})`);

  const tables = await prisma.$queryRaw<TableRow[]>`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema = 'public'
    ORDER BY table_name`;
  console.log(`✔ Tables (${tables.length}): ${tables.map((t) => t.table_name).join(", ")}`);

  const [users, itemTypes, items, collections, tags] = await Promise.all([
    prisma.user.count(),
    prisma.itemType.count(),
    prisma.item.count(),
    prisma.collection.count(),
    prisma.tag.count(),
  ]);
  console.log("✔ Row counts:", { users, itemTypes, items, collections, tags });

  const systemTypes = await prisma.itemType.findMany({
    where: { isSystem: true },
    select: { name: true, icon: true, color: true },
    orderBy: { name: "asc" },
  });
  console.log(`✔ System item types (${systemTypes.length}):`);
  console.table(systemTypes);

  console.log("\nDatabase test passed.");
}

main()
  .catch((error) => {
    console.error("✖ Database test failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
