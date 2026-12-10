import { prisma } from "./db.ts";

try {
  const count = await prisma.demoSessions.count();
  console.log("Liczba sesji:", count);
} finally {
  await prisma.$disconnect();
}
