"use client";

import { useRef, useState, useTransition } from "react";
import { importLeadsCsv } from "@/lib/actions";

interface ImportResult {
  ok?: boolean;
  error?: string;
  inserted?: number;
  invalid?: number;
  duplicates?: number;
  suppressed?: number;
  totalRows?: number;
}

export default function CsvUpload({ campaignId }: { campaignId: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [pending, startTransition] = useTransition();

  function handleFile(file: File) {
    setFileName(file.name);
    setResult(null);
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      startTransition(async () => {
        const res = await importLeadsCsv(campaignId, text);
        setResult(res as ImportResult);
      });
    };
    reader.readAsText(file);
  }

  return (
    <div className="card p-5">
      <h3 className="font-medium mb-1">Import leads from CSV</h3>
      <p className="text-sm text-muted mb-4">
        Columns: <code className="text-foreground">email</code> (required),{" "}
        <code className="text-foreground">first_name</code>,{" "}
        <code className="text-foreground">company</code>. Any extra columns are stored as custom
        fields and become <code className="text-foreground">{"{{placeholders}}"}</code>. Invalid
        emails and duplicates are skipped automatically.
      </p>

      <div
        className="border border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-accent/60 transition-colors"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files?.[0];
          if (f) handleFile(f);
        }}
      >
        <p className="text-sm">
          {pending ? "Importing…" : fileName ? fileName : "Drop a CSV here or click to browse"}
        </p>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
          }}
        />
      </div>

      {result?.error && <p className="text-sm text-red-400 mt-3">{result.error}</p>}
      {result?.ok && (
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-sm">
          <div className="card p-3">
            <p className="text-lg font-semibold text-emerald-400">{result.inserted}</p>
            <p className="text-xs text-muted">imported</p>
          </div>
          <div className="card p-3">
            <p className="text-lg font-semibold">{result.duplicates}</p>
            <p className="text-xs text-muted">duplicates</p>
          </div>
          <div className="card p-3">
            <p className="text-lg font-semibold">{result.invalid}</p>
            <p className="text-xs text-muted">invalid</p>
          </div>
          <div className="card p-3">
            <p className="text-lg font-semibold">{result.suppressed}</p>
            <p className="text-xs text-muted">suppressed</p>
          </div>
        </div>
      )}
    </div>
  );
}
