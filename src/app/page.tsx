import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/dashboard");

  return (
    <main className="min-h-screen flex flex-col">
      <header className="flex items-center justify-between px-6 py-5 max-w-5xl mx-auto w-full">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-md bg-accent flex items-center justify-center text-sm font-bold text-accent-fg">
            C
          </div>
          <span className="font-semibold tracking-tight">ColdSend</span>
        </div>
        <nav className="flex items-center gap-3 text-sm">
          <Link href="/login" className="text-muted hover:text-foreground">
            Sign in
          </Link>
          <Link href="/signup" className="btn-primary">
            Get started
          </Link>
        </nav>
      </header>

      <section className="flex-1 flex items-center">
        <div className="max-w-3xl mx-auto px-6 text-center py-20">
          <p className="text-accent text-sm font-medium mb-4">
            Cold email for builders, not enterprises
          </p>
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-tight">
            Send 20–100 personalised cold emails a week.
            <br />
            Without the bloated price tag.
          </h1>
          <p className="text-muted mt-6 text-lg max-w-xl mx-auto">
            ColdSend is a stripped-down cold email pipeline for solo developers
            and indie hackers. CSV in, AI-personalised sequences out, with
            follow-ups, tracking and deliverability basics handled.
          </p>
          <div className="mt-8 flex items-center justify-center gap-3">
            <Link href="/signup" className="btn-primary">
              Start sending free
            </Link>
            <Link href="/login" className="btn-ghost">
              I have an account
            </Link>
          </div>

          <div className="grid sm:grid-cols-3 gap-4 mt-16 text-left">
            {[
              ["AI personalisation", "claude-sonnet-4-5 writes a unique opener for every lead."],
              ["Auto follow-ups", "Multi-step sequences that stop the moment someone replies."],
              ["Deliverability basics", "Rate limits, warm-up, unsubscribe and suppression built in."],
            ].map(([title, body]) => (
              <div key={title} className="card p-5">
                <h3 className="font-medium mb-1.5">{title}</h3>
                <p className="text-sm text-muted">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
