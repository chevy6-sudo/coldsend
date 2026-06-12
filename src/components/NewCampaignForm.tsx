"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { createCampaign } from "@/lib/actions";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary" disabled={pending}>
      {pending ? "Creating…" : "Create"}
    </button>
  );
}

export default function NewCampaignForm() {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button className="btn-primary" onClick={() => setOpen(true)}>
        New campaign
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
      <div className="card relative w-full max-w-md p-6">
        <h2 className="font-semibold mb-1">New campaign</h2>
        <p className="text-sm text-muted mb-4">Give your campaign a name to get started.</p>
        <form action={createCampaign} className="space-y-4">
          <div>
            <label className="label" htmlFor="name">
              Campaign name
            </label>
            <input id="name" name="name" required className="input" placeholder="Q3 outbound — SaaS founders" autoFocus />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <Submit />
          </div>
        </form>
      </div>
    </div>
  );
}
