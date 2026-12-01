import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import DocList from "@/components/DocList";
import LoginPicker from "@/components/LoginPicker";

export default async function Home() {
  const user = await getCurrentUser();

  if (!user) {
    const users = await prisma.user.findMany({
      select: { id: true, name: true, email: true },
      orderBy: { name: "asc" },
    });
    return <LoginPicker users={users} />;
  }

  const [owned, shared] = await Promise.all([
    prisma.document.findMany({
      where: { ownerId: user.id },
      orderBy: { updatedAt: "desc" },
      include: { owner: { select: { name: true } }, _count: { select: { shares: true } } },
    }),
    prisma.document.findMany({
      where: { shares: { some: { userId: user.id } } },
      orderBy: { updatedAt: "desc" },
      include: { owner: { select: { name: true } } },
    }),
  ]);

  return <DocList user={user} owned={owned} shared={shared} />;
}
