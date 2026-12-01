import { parse as markdownToHtml } from "marked";
import mammoth from "mammoth";

export class UnsupportedFileError extends Error {
  constructor(ext: string) {
    super(`Unsupported file type: ${ext}`);
    this.name = "UnsupportedFileError";
  }
}

export async function fileToHtml(filename: string, buffer: Buffer): Promise<string> {
  const ext = filename.slice(filename.lastIndexOf(".")).toLowerCase();

  if (ext === ".txt") {
    return buffer
      .toString("utf8")
      .split(/\n{2,}/)
      .map((block) =>
        `<p>${block
          .split("\n")
          .map((line) => escapeHtml(line))
          .join("<br>")}</p>`
      )
      .join("");
  }

  if (ext === ".md") {
    // marked returns a string synchronously; await handles the overloaded signature
    return String(await markdownToHtml(buffer.toString("utf8")));
  }

  if (ext === ".docx") {
    const result = await mammoth.convertToHtml({ buffer });
    return result.value;
  }

  throw new UnsupportedFileError(ext);
}

// TipTap's schema drops any tags it doesn't recognise (e.g. <script>), so
// content is sanitised at render time without a separate sanitizer library.

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
