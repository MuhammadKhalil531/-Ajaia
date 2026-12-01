import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { canView, canManage } from "@/lib/access";

type Params = { params: Promise<{ id: string }> };

async function requireOwner(docId: string, userId: string) {
  const doc = await prisma.document.findUnique({
    where: { id: docId },
    include: { shares: true },
  });
  if (!doc || !canView(doc, doc.shares, userId)) return { error: "Not found", status: 404 } as const;
  if (!canManage(doc, userId))
    return { error: "Only the owner can share or delete this document", status: 403 } as const;
  return { doc };
}

const ShareBody = z.object({ email: z.string().email() });

export async function POST(req: NextRequest, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const result = await requireOwner(id, user.id);
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });

  const body = await req.json().catch(() => null);
  const parsed = ShareBody.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  const target = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (!target) return NextResponse.json({ error: "User not found" }, { status: 404 });
  if (target.id === user.id) return NextResponse.json({ error: "Cannot share with yourself" }, { status: 400 });

  await prisma.documentShare.upsert({
    where: { documentId_userId: { documentId: id, userId: target.id } },
    update: {},
    create: { documentId: id, userId: target.id },
  });

  return NextResponse.json({ ok: true });
}
