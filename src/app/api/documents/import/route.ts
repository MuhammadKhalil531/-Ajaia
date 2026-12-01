import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fileToHtml, UnsupportedFileError } from "@/lib/import";

export const runtime = "nodejs";

const ALLOWED_EXTS = new Set([".txt", ".md", ".docx"]);
const MAX_BYTES = 4 * 1024 * 1024; // 4 MB

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart request" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const name = file.name;
  const ext = name.slice(name.lastIndexOf(".")).toLowerCase();

  if (!ALLOWED_EXTS.has(ext)) {
    return NextResponse.json(
      { error: `Unsupported file type "${ext}". Allowed: .txt, .md, .docx` },
      { status: 400 }
    );
  }

  if (file.size === 0) {
    return NextResponse.json({ error: "File is empty" }, { status: 422 });
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "File exceeds the 4 MB limit" }, { status: 413 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const dotIndex = name.lastIndexOf(".");
  const rawTitle = dotIndex > 0 ? name.slice(0, dotIndex) : name;
  const title = rawTitle.trim().slice(0, 200) || "Imported document";

  let content: string;
  try {
    content = await fileToHtml(name, buffer);
  } catch (err) {
    if (err instanceof UnsupportedFileError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Could not parse file" }, { status: 422 });
  }

  if (!content.trim()) {
    return NextResponse.json({ error: "File produced no content" }, { status: 422 });
  }

  const doc = await prisma.document.create({
    data: { title, content, ownerId: user.id },
  });

  return NextResponse.json({ id: doc.id }, { status: 201 });
}
