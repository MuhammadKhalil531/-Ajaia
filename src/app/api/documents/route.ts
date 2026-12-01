import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const CreateBody = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  content: z.string().max(1_000_000).optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [owned, shared] = await Promise.all([
    prisma.document.findMany({
      where: { ownerId: user.id },
      orderBy: { updatedAt: "desc" },
      include: { owner: { select: { id: true, name: true } } },
    }),
    prisma.document.findMany({
      where: { shares: { some: { userId: user.id } } },
      orderBy: { updatedAt: "desc" },
      include: { owner: { select: { id: true, name: true } } },
    }),
  ]);

  return NextResponse.json({ owned, shared });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = CreateBody.safeParse(body ?? {});
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });

  let doc;
  try {
    doc = await prisma.document.create({
      data: {
        title: parsed.data.title ?? "Untitled document",
        content: parsed.data.content ?? "",
        ownerId: user.id,
      },
    });
  } catch {
    return NextResponse.json({ error: "Could not create document" }, { status: 500 });
  }

  return NextResponse.json(doc, { status: 201 });
}
