"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useRef, useState } from "react";

type Doc = {
  id: string;
  title: string;
  updatedAt: Date;
  owner: { name: string };
  _count?: { shares: number };
};

type User = { id: string; name: string; email: string };

function relativeTime(date: Date): string {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(date).toLocaleDateString();
}

function DocRow({ doc, badge }: { doc: Doc; badge: React.ReactNode }) {
  return (
    <Link
      href={`/docs/${doc.id}`}
      className="flex items-center justify-between px-4 py-3 rounded-lg hover:bg-gray-50 border border-transparent hover:border-gray-200 transition-colors group"
    >
      <div className="flex items-center gap-3 min-w-0">
        <svg className="w-5 h-5 text-blue-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <span className="font-medium text-gray-900 truncate group-hover:text-blue-700">{doc.title}</span>
        {badge}
      </div>
      <span className="text-xs text-gray-400 shrink-0 ml-4">{relativeTime(doc.updatedAt)}</span>
    </Link>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <p className="text-sm text-gray-400 px-4 py-3">{message}</p>
  );
}

export default function DocList({
  user,
  owned,
  shared,
}: {
  user: User;
  owned: Doc[];
  shared: Doc[];
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!fileInputRef.current) return;
    fileInputRef.current.value = "";
    if (!file) return;

    setImporting(true);
    setImportError(null);

    const form = new FormData();
    form.append("file", file);

    const res = await fetch("/api/documents/import", { method: "POST", body: form });
    setImporting(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setImportError(data.error ?? "Import failed. Please try again.");
      return;
    }

    const { id } = await res.json();
    router.push(`/docs/${id}`);
  }

  async function handleLogout() {
    await fetch("/api/session", { method: "DELETE" });
    router.refresh();
  }

  async function handleNew() {
    const res = await fetch("/api/documents", { method: "POST" });
    const doc = await res.json();
    router.push(`/docs/${doc.id}`);
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa]">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
        <span className="text-lg font-semibold text-gray-800">Ajaia Docs</span>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-600">{user.name}</span>
          <button
            onClick={handleLogout}
            className="text-sm text-blue-600 hover:underline"
          >
            Switch user
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-3xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xl font-semibold text-gray-800">Documents</h2>
          <div className="flex items-center gap-2">
            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.docx"
              className="hidden"
              onChange={handleImport}
            />
            <button
              onClick={() => { setImportError(null); fileInputRef.current?.click(); }}
              disabled={importing}
              className="flex items-center gap-2 bg-white text-gray-700 text-sm font-medium px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              {importing ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  Importing…
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  </svg>
                  Import file
                </>
              )}
            </button>
            <button
              onClick={handleNew}
              className="flex items-center gap-2 bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              New document
            </button>
          </div>
        </div>
        <p className="text-xs text-gray-400 mb-6 text-right">Supported: .txt, .md, .docx (max 4 MB)</p>
        {importError && (
          <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            {importError}
          </div>
        )}

        {/* My documents */}
        <section className="mb-8">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2 px-1">My documents</h3>
          <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
            {owned.length === 0 ? (
              <EmptyState message="No documents yet. Create your first one above." />
            ) : (
              owned.map((doc) => (
                <DocRow
                  key={doc.id}
                  doc={doc}
                  badge={
                    <span className="flex items-center gap-1.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wide bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">
                        Owner
                      </span>
                      {(doc._count?.shares ?? 0) > 0 && (
                        <span className="text-[10px] text-gray-500">
                          Shared with {doc._count!.shares}
                        </span>
                      )}
                    </span>
                  }
                />
              ))
            )}
          </div>
        </section>

        {/* Shared with me */}
        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2 px-1">Shared with me</h3>
          <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
            {shared.length === 0 ? (
              <EmptyState message="Nothing shared with you yet." />
            ) : (
              shared.map((doc) => (
                <DocRow
                  key={doc.id}
                  doc={doc}
                  badge={
                    <span className="text-[10px] font-semibold uppercase tracking-wide bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                      Shared by {doc.owner.name}
                    </span>
                  }
                />
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
