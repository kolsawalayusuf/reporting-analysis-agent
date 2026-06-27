import { redirect } from "next/navigation";
import { Navigation } from "@/components/nav";
import { SignOutButton } from "@/components/auth-actions";
import { createClient } from "@/lib/supabase/server";

export default async function ProtectedLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-panel">
      <div className="grid min-h-screen lg:grid-cols-[260px_1fr]">
        <aside className="border-b border-line bg-panel px-5 py-5 lg:border-b-0 lg:border-r">
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-wide text-accent">
              Tea & Buns Cafe
            </p>
            <h1 className="mt-2 text-lg font-semibold leading-6 text-ink">
              AI Reporting Command Center
            </h1>
          </div>
          <Navigation />
        </aside>

        <section className="flex min-w-0 flex-col">
          <header className="flex items-center justify-between border-b border-line bg-white px-6 py-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted">
                Private workspace
              </p>
              <p className="mt-1 text-sm text-ink">{user.email}</p>
            </div>
            <SignOutButton />
          </header>
          <div className="flex-1 px-6 py-8">{children}</div>
        </section>
      </div>
    </main>
  );
}
