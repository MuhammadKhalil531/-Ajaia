"use client";

import { useState, useRef, useCallback } from "react";
import Link from "next/link";
import Editor from "./Editor";

type SaveStatus = "idle" | "saving" | "saved" | "error";

type Props = {
  docId: string;
  initialTitle: string;
  initialContent: string;
  ownerName: string;
  role: "owner" | "editor";
};

export default function EditorShell({ docId, initialTitle, initialContent, ownerName, role }: Props) {
  const [title, setTitle] = useState(initialTitle);
  const [titleInput, setTitleInput] = useState(initialTitle);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const latestContent = useRef(initialContent);

  async function patchDoc(fields: { title?: string; content?: string }) {
    const res = await fetch(`/api/documents/${docId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fields),
    });
    return res.ok;
  }

  async function handleTitleCommit() {
    const trimmed = titleInput.trim();
    if (trimmed === title) return;
    if (!trimmed || trimmed.length > 200) {
      setTitleInput(title);
      setTitleError("Title must be 1–200 characters.");
      setTimeout(() => setTitleError(null), 3000);
      return;
    }
    setSaveStatus("saving");
    const ok = await patchDoc({ title: trimmed });
    if (ok) {
      setTitle(trimmed);
      setTitleError(null);
      setSaveStatus("saved");
    } else {
      setTitleInput(title);
      setTitleError("Couldn't save title — please try again.");
      setSaveStatus("error");
    }
  }

  const handleContentSave = useCallback(
    async (html: string) => {
      latestContent.current = html;
      return patchDoc({ content: html });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [docId]
  );

  return (
    <div className="min-h-screen bg-[#f8f9fa]">
      {/* Top bar */}
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center gap-4">
        <Link href="/" className="text-sm text-blue-600 hover:underline shrink-0">
          ← Home
        </Link>

        <div className="flex-1 min-w-0">
          <input
            value={titleInput}
            onChange={(e) => setTitleInput(e.target.value)}
            onBlur={handleTitleCommit}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.currentTarget.blur();
              } else if (e.key === "Escape") {
                setTitleInput(title);
                e.currentTarget.blur();
              }
            }}
            className="w-full text-lg font-semibold text-gray-900 bg-transparent border-0 outline-none focus:bg-gray-50 focus:ring-1 focus:ring-blue-300 rounded px-1 py-0.5 truncate"
            aria-label="Document title"
          />
          {titleError && (
            <p className="text-xs text-red-500 mt-0.5 px-1">{titleError}</p>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs text-gray-500">by {ownerName}</span>
          <span
            className={`text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded ${
              role === "owner"
                ? "bg-blue-100 text-blue-700"
                : "bg-gray-100 text-gray-600"
            }`}
          >
            {role}
          </span>
          {/* Share button slot — sharing UI to be added */}
          <button
            disabled
            title="Sharing coming soon"
            className="text-sm px-3 py-1.5 rounded-lg border border-gray-200 text-gray-400 cursor-not-allowed"
          >
            Share
          </button>
        </div>
      </header>

      {/* Page canvas */}
      <main className="max-w-[816px] mx-auto my-8 bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <Editor
          initialContent={initialContent}
          onSave={handleContentSave}
          saveStatus={saveStatus}
          setSaveStatus={setSaveStatus}
        />
      </main>
    </div>
  );
}
