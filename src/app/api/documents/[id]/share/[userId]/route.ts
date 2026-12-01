import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { canView, canManage } from "@/lib/access";

type Params = { params: Promise<{ id: string; userId: string }> };

export async function DELETE(_req: NextRequest, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id, userId } = await params;
  const doc = await prisma.document.findUnique({ where: { id }, include: { shares: true } });
  if (!doc || !canView(doc, doc.shares, user.id))
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!canManage(doc, user.id))
    return NextResponse.json({ error: "Only the owner can share or delete this document" }, { status: 403 });

  await prisma.documentShare.deleteMany({ where: { documentId: id, userId } });
  return NextResponse.json({ ok: true });
}
