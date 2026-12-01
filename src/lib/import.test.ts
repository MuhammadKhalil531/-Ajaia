import { describe, it, expect } from "vitest";
import { fileToHtml, UnsupportedFileError } from "./import";

describe("fileToHtml", () => {
  it(".txt splits blank lines into <p> tags", async () => {
    const html = await fileToHtml("hello.txt", Buffer.from("first paragraph\n\nsecond paragraph"));
    expect(html).toContain("<p>first paragraph</p>");
    expect(html).toContain("<p>second paragraph</p>");
  });

  it(".txt escapes HTML so <b> stays as literal text", async () => {
    const html = await fileToHtml("test.txt", Buffer.from("<b>bold</b>"));
    expect(html).toContain("&lt;b&gt;bold&lt;/b&gt;");
    expect(html).not.toContain("<b>");
  });

  it(".txt keeps single line breaks as <br>", async () => {
    const html = await fileToHtml("test.txt", Buffer.from("line one\nline two"));
    expect(html).toContain("line one<br>line two");
  });

  it(".md converts headings to <h1>", async () => {
    const html = await fileToHtml("doc.md", Buffer.from("# Hello World"));
    expect(html).toContain("<h1>Hello World</h1>");
  });

  it(".md converts bullet lists to <ul>/<li>", async () => {
    const html = await fileToHtml("doc.md", Buffer.from("- alpha\n- beta"));
    expect(html).toContain("<ul>");
    expect(html).toContain("<li>alpha</li>");
  });

  it("unsupported extension throws UnsupportedFileError", async () => {
    await expect(fileToHtml("file.pdf", Buffer.from("data"))).rejects.toBeInstanceOf(
      UnsupportedFileError
    );
  });
});

// title derivation logic mirrored from import route
function deriveTitle(name: string): string {
  const dotIndex = name.lastIndexOf(".");
  const rawTitle = dotIndex > 0 ? name.slice(0, dotIndex) : name;
  return rawTitle.trim().slice(0, 200) || "Imported document";
}

describe("import title derivation", () => {
  it("strips extension from normal filename", () => {
    expect(deriveTitle("my-notes.txt")).toBe("my-notes");
  });

  it("dotfile with no stem falls back to full name", () => {
    expect(deriveTitle(".docx")).toBe(".docx");
  });

  it("filename with no extension uses full name", () => {
    expect(deriveTitle("README")).toBe("README");
  });

  it("very long filename is clamped to 200 chars", () => {
    const long = "a".repeat(300) + ".txt";
    expect(deriveTitle(long).length).toBe(200);
  });

  it("whitespace-only stem falls back to 'Imported document'", () => {
    expect(deriveTitle("   .txt")).toBe("Imported document");
  });
});
