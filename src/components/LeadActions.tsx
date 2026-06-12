"use client";

import { useTransition } from "react";
import { markLeadReplied, setLeadStatus, deleteLead } from "@/lib/actions";
import type { LeadStatus } from "@/lib/types";

export default function LeadActions({
  leadId,
  status,
}: {
  leadId: string;
  status: LeadStatus;
}) {
  const [pending, startTransition] = useTransition();

  const run = (fn: () => Promise<unknown>) => startTransition(() => void fn());

  return (
    <div className="flex items-center gap-2 justify-end">
      {status !== "replied" && (
        <button
          className="text-xs text-emerald-400 hover:underline disabled:opacity-50"
          disabled={pending}
          onClick={() => run(() => markLeadReplied(leadId))}
        >
          Mark replied
        </button>
      )}
      {status === "active" && (
        <button
          className="text-xs text-muted hover:text-foreground disabled:opacity-50"
          disabled={pending}
          onClick={() => run(() => setLeadStatus(leadId, "paused"))}
        >
          Pause
        </button>
      )}
      {(status === "paused" || status === "completed") && (
        <button
          className="text-xs text-muted hover:text-foreground disabled:opacity-50"
          disabled={pending}
          onClick={() => run(() => setLeadStatus(leadId, "active"))}
        >
          Resume
        </button>
      )}
      <button
        className="text-xs text-red-400 hover:underline disabled:opacity-50"
        disabled={pending}
        onClick={() => {
          if (confirm("Delete this lead?")) run(() => deleteLead(leadId));
        }}
      >
        Delete
      </button>
    </div>
  );
}
