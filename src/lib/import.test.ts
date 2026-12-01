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
