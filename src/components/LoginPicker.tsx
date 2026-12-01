"use client";

import { useRouter } from "next/navigation";

type User = { id: string; name: string; email: string };

export default function LoginPicker({ users }: { users: User[] }) {
  const router = useRouter();

  async function loginAs(userId: string) {
    await fetch("/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    router.refresh();
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#f8f9fa]">
      <div className="bg-white rounded-xl shadow-md p-8 w-full max-w-sm">
        <h1 className="text-2xl font-semibold text-gray-900 mb-1">Ajaia Docs</h1>
        <p className="text-sm text-gray-500 mb-6">
          Sign in to continue
        </p>
        <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded px-3 py-2 mb-5">
          <strong>Demo auth:</strong> No passwords — select a seeded user. Intentional scope cut for this assessment.
        </p>
        <div className="space-y-2">
          {users.map((u) => (
            <button
              key={u.id}
              onClick={() => loginAs(u.id)}
              className="w-full text-left px-4 py-3 rounded-lg border border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-colors"
            >
              <div className="font-medium text-gray-900">{u.name}</div>
              <div className="text-xs text-gray-500">{u.email}</div>
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}
