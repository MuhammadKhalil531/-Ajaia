import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { canManage } from "@/lib/access";
import EditorShell from "@/components/EditorShell";
import Link from "next/link";

type Params = { params: Promise<{ id: string }> };

export default async function DocPage({ params }: Params) {
  const { id } = await params;
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8f9fa]">
        <div className="text-center">
          <p className="text-gray-600 mb-3">You need to be logged in.</p>
          <Link href="/" className="text-blue-600 hover:underline">
            Go home
          </Link>
        </div>
      </div>
    );
  }

  const [doc, allUsers] = await Promise.all([
    prisma.document.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true } },
        shares: { include: { user: { select: { id: true, name: true, email: true } } } },
      },
    }),
    prisma.user.findMany({
      where: { id: { not: user.id } },
      select: { id: true, name: true, email: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const hasAccess =
    doc && (doc.ownerId === user.id || doc.shares.some((s) => s.userId === user.id));

  if (!doc || !hasAccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8f9fa]">
        <div className="text-center">
          <p className="text-gray-700 mb-3">Document not found or you don&apos;t have access.</p>
          <Link href="/" className="text-blue-600 hover:underline">
            Back to home
          </Link>
        </div>
      </div>
    );
  }

  const role = canManage(doc, user.id) ? "owner" : "editor";
  const initialShares = doc.shares.map((s) => s.user);

  return (
    <EditorShell
      docId={id}
      initialTitle={doc.title}
      initialContent={doc.content}
      ownerName={doc.owner.name}
      role={role}
      currentUserId={user.id}
      initialShares={initialShares}
      allUsers={allUsers}
    />
  );
}
