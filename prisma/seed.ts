import "dotenv/config";
import { prisma } from "../src/lib/prisma";

const systemItemTypes = [
  { name: "snippet", icon: "Code", color: "#3b82f6", isSystem: true },
  { name: "prompt", icon: "Sparkles", color: "#8b5cf6", isSystem: true },
  { name: "command", icon: "Terminal", color: "#f97316", isSystem: true },
  { name: "note", icon: "StickyNote", color: "#fde047", isSystem: true },
  { name: "file", icon: "File", color: "#6b7280", isSystem: true },
  { name: "image", icon: "Image", color: "#ec4899", isSystem: true },
  { name: "link", icon: "Link", color: "#10b981", isSystem: true },
];

// Postgres treats NULLs as distinct in unique indexes, so @@unique([name, userId])
// can't be used to upsert system types (userId = null). Find first, then create or update.
async function seedSystemItemTypes() {
  for (const type of systemItemTypes) {
    const existing = await prisma.itemType.findFirst({
      where: { name: type.name, userId: null },
    });

    if (existing) {
      await prisma.itemType.update({ where: { id: existing.id }, data: type });
      console.log(`  updated ${type.name}`);
    } else {
      await prisma.itemType.create({ data: type });
      console.log(`  created ${type.name}`);
    }
  }
}

async function main() {
  console.log("Seeding system item types...");
  await seedSystemItemTypes();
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
