export default function DashboardPage() {
  return (
    <section>
      <h2 className="text-2xl font-semibold text-ink">Dashboard</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
        Secure reporting workspace for Tea & Buns Cafe. AI-generated charts and
        management summaries will be added in Phase 1B.
      </p>
      <div className="mt-8 rounded-lg border border-line bg-white p-6 shadow-soft">
        <h3 className="text-base font-semibold text-ink">Phase 1A status</h3>
        <p className="mt-2 text-sm leading-6 text-muted">
          Authentication, private routing, business-aware schema preparation,
          and storage structure are ready for upload processing.
        </p>
      </div>
    </section>
  );
}
