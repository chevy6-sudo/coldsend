"use client";

import { useState, useTransition } from "react";
import { regenerateOpener } from "@/lib/actions";

export default function RegenerateOpener({
  leadId,
  opener,
}: {
  leadId: string;
  opener: string | null;
}) {
  const [text, setText] = useState(opener);
  const [pending, startTransition] = useTransition();

  return (
    <div className="card p-4">
      <p className="text-sm min-h-[48px]">
        {text || <span className="text-muted">No opener generated yet.</span>}
      </p>
      <button
        className="btn-ghost mt-3 w-full"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const res = await regenerateOpener(leadId);
            if (res?.opener) setText(res.opener);
          })
        }
      >
        {pending ? "Generating…" : text ? "Regenerate with AI" : "Generate with AI"}
      </button>
    </div>
  );
}
