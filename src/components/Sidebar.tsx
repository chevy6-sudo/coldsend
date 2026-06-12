"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/lib/actions";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: "M3 12l9-9 9 9M5 10v10h14V10" },
  { href: "/campaigns", label: "Campaigns", icon: "M3 5h18M3 12h18M3 19h12" },
  { href: "/leads", label: "Leads", icon: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM3 21v-1a6 6 0 0112 0v1" },
  { href: "/settings", label: "Settings", icon: "M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a7.97 7.97 0 000-6l1.6-1.2-2-3.4-2 1a8 8 0 00-1.7-1L14 0h-4l-.3 2.4a8 8 0 00-1.7 1l-2-1-2 3.4L5.6 9a7.97 7.97 0 000 6L4 16.2l2 3.4 2-1a8 8 0 001.7 1L10 22h4l.3-2.4a8 8 0 001.7-1l2 1 2-3.4z" },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1 px-3">
      {NAV.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
              active
                ? "bg-accent/15 text-foreground"
                : "text-muted hover:text-foreground hover:bg-panel"
            }`}
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
              <path d={item.icon} />
            </svg>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2 px-5 h-16 border-b border-border">
      <div className="h-7 w-7 rounded-md bg-accent flex items-center justify-center text-sm font-bold text-accent-fg">
        C
      </div>
      <span className="font-semibold tracking-tight">ColdSend</span>
    </div>
  );
}

export default function Sidebar({ email }: { email: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Mobile top bar */}
      <div className="md:hidden flex items-center justify-between h-14 px-4 border-b border-border sticky top-0 bg-background z-30">
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 rounded bg-accent flex items-center justify-center text-xs font-bold text-accent-fg">
            C
          </div>
          <span className="font-semibold text-sm">ColdSend</span>
        </div>
        <button onClick={() => setOpen(true)} className="btn-ghost px-2 py-1" aria-label="Open menu">
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
            <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="md:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-64 bg-background border-r border-border flex flex-col">
            <Brand />
            <div className="py-4 flex-1">
              <NavLinks onNavigate={() => setOpen(false)} />
            </div>
            <Footer email={email} />
          </aside>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-60 md:fixed md:inset-y-0 border-r border-border bg-background">
        <Brand />
        <div className="py-4 flex-1 overflow-y-auto">
          <NavLinks />
        </div>
        <Footer email={email} />
      </aside>
    </>
  );
}

function Footer({ email }: { email: string }) {
  return (
    <div className="border-t border-border p-3">
      <div className="px-2 py-1.5 mb-1">
        <p className="text-xs text-muted truncate" title={email}>
          {email}
        </p>
      </div>
      <form action={signOut}>
        <button type="submit" className="btn-ghost w-full justify-start text-sm">
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" />
          </svg>
          Sign out
        </button>
      </form>
    </div>
  );
}
