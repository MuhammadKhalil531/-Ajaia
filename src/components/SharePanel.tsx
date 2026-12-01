"use client";

import { useState, useRef, useEffect } from "react";

export type ShareUser = { id: string; name: string; email: string };

type Props = {
  docId: string;
  ownerName: string;
  initialShares: ShareUser[];
  allUsers: ShareUser[]; // for datalist suggestions (excludes current user server-side)
  onClose: () => void;
};

export default function SharePanel({ docId, ownerName, initialShares, allUsers, onClose }: Props) {
  const [shares, setShares] = useState<ShareUser[]>(initialShares);
  const [email, setEmail] = useState("");
  const [working, setWorking] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "error" | "success"; msg: string } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // close on outside click
  useEffect(() => {
    function onMouseDown(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    }
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [onClose]);

  // close on Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  async function handleShare(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    setWorking(true);
    setFeedback(null);

    const res = await fetch(`/api/documents/${docId}/share`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: trimmed }),
    });

    setWorking(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setFeedback({ kind: "error", msg: data.error ?? "Could not share" });
      return;
    }

    // find the user we just added so we can show them in the list
    const added = allUsers.find((u) => u.email.toLowerCase() === trimmed.toLowerCase());
    if (added && !shares.some((s) => s.id === added.id)) {
      setShares((prev) => [...prev, added]);
    }
    setEmail("");
    setFeedback({ kind: "success", msg: `Shared with ${trimmed}` });
  }

  async function handleRemove(userId: string) {
    setFeedback(null);
    const res = await fetch(`/api/documents/${docId}/share/${userId}`, { method: "DELETE" });
    if (res.ok) {
      setShares((prev) => prev.filter((s) => s.id !== userId));
    } else {
      setFeedback({ kind: "error", msg: "Could not remove user" });
    }
  }

  const datalistId = `share-suggestions-${docId}`;

  return (
    <div
      ref={panelRef}
      className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl border border-gray-200 shadow-lg z-50 p-4"
      role="dialog"
      aria-label="Share document"
    >
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold text-gray-900 text-sm">Share document</h2>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-lg leading-none" aria-label="Close">×</button>
      </div>

      <p className="text-xs text-gray-500 mb-3">
        Shared users can <strong>view and edit</strong> content and title,
        but cannot share or delete this document.
      </p>

      <form onSubmit={handleShare} className="flex gap-2 mb-3">
        <datalist id={datalistId}>
          {allUsers.map((u) => (
            <option key={u.id} value={u.email} label={u.name} />
          ))}
        </datalist>
        <input
          ref={inputRef}
          type="email"
          list={datalistId}
          value={email}
          onChange={(e) => { setEmail(e.target.value); setFeedback(null); }}
          placeholder="Email address"
          className="flex-1 text-sm border border-gray-300 rounded-lg px-3 py-1.5 outline-none focus:ring-2 focus:ring-blue-300"
          required
        />
        <button
          type="submit"
          disabled={working}
          className="text-sm bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 disabled:opacity-50 shrink-0"
        >
          {working ? "…" : "Share"}
        </button>
      </form>

      {feedback && (
        <p className={`text-xs mb-3 px-2 py-1.5 rounded ${
          feedback.kind === "error"
            ? "bg-red-50 text-red-600 border border-red-200"
            : "bg-green-50 text-green-700 border border-green-200"
        }`}>
          {feedback.msg}
        </p>
      )}

      <div className="border-t border-gray-100 pt-3">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400 mb-2">People with access</p>
        <ul className="space-y-1">
          {/* Owner row (never removable) */}
          <li className="flex items-center justify-between gap-2 text-sm py-1">
            <span className="text-gray-700 truncate">{ownerName}</span>
            <span className="text-[10px] font-semibold uppercase bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded shrink-0">Owner</span>
          </li>
          {shares.map((u) => (
            <li key={u.id} className="flex items-center justify-between gap-2 text-sm py-1">
              <span className="text-gray-700 truncate">{u.name} <span className="text-gray-400 text-xs">({u.email})</span></span>
              <button
                onClick={() => handleRemove(u.id)}
                className="text-xs text-red-500 hover:text-red-700 hover:underline shrink-0"
              >
                Remove
              </button>
            </li>
          ))}
          {shares.length === 0 && (
            <li className="text-xs text-gray-400">Not shared with anyone yet.</li>
          )}
        </ul>
      </div>
    </div>
  );
}
