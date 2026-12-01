"use client";

import { useState, useRef, useCallback } from "react";
import Link from "next/link";
import Editor, { type SaveStatus } from "./Editor";
import SharePanel, { type ShareUser } from "./SharePanel";

type Props = {
  docId: string;
  initialTitle: string;
  initialContent: string;
  ownerName: string;
  role: "owner" | "editor";
  currentUserId: string;
  initialShares: ShareUser[];
  allUsers: ShareUser[]; // everyone except current user, for datalist
};

export default function EditorShell({
  docId,
  initialTitle,
  initialContent,
  ownerName,
  role,
  currentUserId: _currentUserId,
  initialShares,
  allUsers,
}: Props) {
  const [title, setTitle] = useState(initialTitle);
  const [titleInput, setTitleInput] = useState(initialTitle);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [shareOpen, setShareOpen] = useState(false);
  const [revoked, setRevoked] = useState(false);
  const latestContent = useRef(initialContent);

  async function patchDoc(
    fields: { title?: string; content?: string },
    init?: { keepalive?: boolean }
  ): Promise<"ok" | "error" | "revoked"> {
    const res = await fetch(`/api/documents/${docId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fields),
      ...init,
    });
    if (res.status === 404 || res.status === 403) return "revoked";
    return res.ok ? "ok" : "error";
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
    const result = await patchDoc({ title: trimmed });
    if (result === "revoked") {
      setRevoked(true);
    } else if (result === "ok") {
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
    async (html: string, init?: { keepalive?: boolean }) => {
      latestContent.current = html;
      return patchDoc({ content: html }, init);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [docId]
  );

  return (
    <div className="min-h-screen bg-[#f8f9fa]">
      {/* Access revoked banner */}
      {revoked && (
        <div className="bg-red-600 text-white text-sm text-center px-4 py-3 flex items-center justify-center gap-4">
          <span>You no longer have access to this document.</span>
          <Link href="/" className="underline font-medium">
            Go home
          </Link>
        </div>
      )}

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
            disabled={revoked}
          />
          {titleError && (
            <p className="text-xs text-red-500 mt-0.5 px-1">{titleError}</p>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {/* Save status — always visible in the header */}
          <span className="text-xs w-28 text-right">
            {saveStatus === "saving" && <span className="text-gray-400">Saving…</span>}
            {saveStatus === "saved" && <span className="text-gray-400">Saved</span>}
            {saveStatus === "error" && <span className="text-red-500">Couldn&apos;t save — retrying</span>}
          </span>

          {role === "owner" ? (
            <>
              <span className="text-[10px] font-semibold uppercase tracking-wide bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                Owner
              </span>
              {/* Share button with panel */}
              <div className="relative">
                <button
                  onClick={() => setShareOpen((o) => !o)}
                  disabled={revoked}
                  className="text-sm px-3 py-1.5 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-40"
                >
                  Share
                </button>
                {shareOpen && (
                  <SharePanel
                    docId={docId}
                    ownerName={ownerName}
                    initialShares={initialShares}
                    allUsers={allUsers}
                    onClose={() => setShareOpen(false)}
                  />
                )}
              </div>
            </>
          ) : (
            <>
              <span className="text-[10px] font-semibold uppercase tracking-wide bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                Editor
              </span>
              <span className="text-xs text-gray-500">Shared with you by {ownerName}</span>
            </>
          )}
        </div>
      </header>

      {/* Page canvas */}
      <main className="max-w-[816px] mx-auto my-8 bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <Editor
          initialContent={initialContent}
          onSave={handleContentSave}
          setSaveStatus={setSaveStatus}
          onAccessRevoked={() => setRevoked(true)}
        />
      </main>
    </div>
  );
}
