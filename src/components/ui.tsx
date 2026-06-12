import Link from "next/link";
import type { LeadStatus } from "@/lib/types";

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 mb-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-muted mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string | number;
  sub?: string;
}) {
  return (
    <div className="card p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="text-2xl font-semibold mt-1 tabular-nums">{value}</p>
      {sub && <p className="text-xs text-muted mt-1">{sub}</p>}
    </div>
  );
}

const STATUS_STYLES: Record<string, string> = {
  active: "bg-blue-500/15 text-blue-300",
  replied: "bg-emerald-500/15 text-emerald-300",
  completed: "bg-zinc-500/15 text-zinc-300",
  bounced: "bg-red-500/15 text-red-300",
  unsubscribed: "bg-amber-500/15 text-amber-300",
  paused: "bg-zinc-600/20 text-zinc-400",
};

export function StatusBadge({ status }: { status: LeadStatus | string }) {
  return (
    <span className={`badge ${STATUS_STYLES[status] ?? "bg-zinc-500/15 text-zinc-300"}`}>
      {status}
    </span>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="card p-12 text-center">
      <h3 className="font-medium">{title}</h3>
      <p className="text-sm text-muted mt-1 max-w-sm mx-auto">{description}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="text-sm text-muted hover:text-foreground inline-flex items-center gap-1 mb-4">
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M15 18l-6-6 6-6" />
      </svg>
      {label}
    </Link>
  );
}
