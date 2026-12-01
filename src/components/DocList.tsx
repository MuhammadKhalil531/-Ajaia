"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";

type Doc = {
  id: string;
  title: string;
  updatedAt: Date;
  owner: { name: string };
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
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-xl font-semibold text-gray-800">Documents</h2>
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
                    <span className="text-[10px] font-semibold uppercase tracking-wide bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">
                      Owner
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
