import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { cookies } from "next/headers";

const PostBody = z.object({ userId: z.string() });

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = PostBody.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  const user = await prisma.user.findUnique({ where: { id: parsed.data.userId } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const cookieStore = await cookies();
  cookieStore.set("uid", user.id, { httpOnly: true, path: "/", sameSite: "lax" });
  return NextResponse.json({ id: user.id, name: user.name, email: user.email });
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete("uid");
  return NextResponse.json({ ok: true });
}
