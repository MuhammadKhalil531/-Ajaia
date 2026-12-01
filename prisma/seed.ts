import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const alice = await prisma.user.upsert({
    where: { email: "alice@ajaia.dev" },
    update: {},
    create: { email: "alice@ajaia.dev", name: "Alice" },
  });

  const bob = await prisma.user.upsert({
    where: { email: "bob@ajaia.dev" },
    update: {},
    create: { email: "bob@ajaia.dev", name: "Bob" },
  });

  await prisma.user.upsert({
    where: { email: "carol@ajaia.dev" },
    update: {},
    create: { email: "carol@ajaia.dev", name: "Carol" },
  });

  const doc = await prisma.document.upsert({
    where: { id: "sample-doc-001" },
    update: {},
    create: {
      id: "sample-doc-001",
      title: "Welcome to Ajaia Docs",
      content: `<h1>Welcome to Ajaia Docs</h1><p>This is a <strong>collaborative document editor</strong>.</p><ul><li>Real-time editing</li><li>Easy sharing</li><li>Minimal interface</li></ul>`,
      ownerId: alice.id,
    },
  });

  await prisma.documentShare.upsert({
    where: { documentId_userId: { documentId: doc.id, userId: bob.id } },
    update: {},
    create: { documentId: doc.id, userId: bob.id },
  });

  console.log("Seed complete");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
