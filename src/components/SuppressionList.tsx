"use client";

import { useTransition } from "react";
import { removeSuppression } from "@/lib/actions";
import type { SuppressionEntry } from "@/lib/types";

export default function SuppressionList({ entries }: { entries: SuppressionEntry[] }) {
  const [pending, startTransition] = useTransition();

  if (entries.length === 0) {
    return (
      <div className="card p-8 text-center text-sm text-muted">
        No suppressed addresses. Unsubscribes and bounces appear here.
      </div>
    );
  }

  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-muted border-b border-border">
            <th className="font-medium px-4 py-3">Email</th>
            <th className="font-medium px-4 py-3">Reason</th>
            <th className="font-medium px-4 py-3">Added</th>
            <th className="font-medium px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((e) => (
            <tr key={e.id} className="border-b border-border last:border-0">
              <td className="px-4 py-3">{e.email}</td>
              <td className="px-4 py-3 text-muted">{e.reason}</td>
              <td className="px-4 py-3 text-muted">{new Date(e.created_at).toLocaleDateString()}</td>
              <td className="px-4 py-3 text-right">
                <button
                  className="text-xs text-red-400 hover:underline disabled:opacity-50"
                  disabled={pending}
                  onClick={() => startTransition(() => void removeSuppression(e.id))}
                >
                  Remove
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
