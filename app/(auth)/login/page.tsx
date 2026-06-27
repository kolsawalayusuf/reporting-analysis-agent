import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type LoginPageProps = {
  searchParams: Promise<{
    error?: string;
    next?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;

  async function login(formData: FormData) {
    "use server";

    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");
    const next = String(formData.get("next") ?? "/dashboard");
    const supabase = await createClient();

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      redirect(`/login?error=${encodeURIComponent(error.message)}`);
    }

    redirect(next.startsWith("/") ? next : "/dashboard");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-panel px-6 py-12">
      <section className="w-full max-w-md rounded-lg border border-line bg-white p-8 shadow-soft">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-accent">
            Tea & Buns Cafe
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-ink">
            AI Reporting Command Center
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted">
            Sign in with an administrator-managed account to access private
            reporting tools.
          </p>
        </div>

        <form action={login} className="space-y-5">
          <input name="next" type="hidden" value={params.next ?? "/dashboard"} />
          <div>
            <label className="block text-sm font-medium text-ink" htmlFor="email">
              Email
            </label>
            <input
              autoComplete="email"
              className="mt-2 w-full rounded-md border border-line px-3 py-2 text-ink outline-none ring-accent/20 focus:ring-4"
              id="email"
              name="email"
              required
              type="email"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink" htmlFor="password">
              Password
            </label>
            <input
              autoComplete="current-password"
              className="mt-2 w-full rounded-md border border-line px-3 py-2 text-ink outline-none ring-accent/20 focus:ring-4"
              id="password"
              name="password"
              required
              type="password"
            />
          </div>

          {params.error ? (
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {params.error}
            </p>
          ) : null}

          <button
            className="w-full rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-black"
            type="submit"
          >
            Sign in
          </button>
        </form>

        <p className="mt-6 text-xs leading-5 text-muted">
          Account creation is restricted. Contact an administrator for access.
        </p>
      </section>
    </main>
  );
}
