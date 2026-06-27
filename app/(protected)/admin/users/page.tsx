export default function AdminUsersPage() {
  return (
    <section>
      <h2 className="text-2xl font-semibold text-ink">User Administration</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
        User creation is intentionally admin-managed. Role assignment for Admin,
        Manager, and Viewer is prepared in the database schema.
      </p>
      <div className="mt-8 rounded-lg border border-line bg-white p-6 text-sm text-muted shadow-soft">
        Admin user management placeholder
      </div>
    </section>
  );
}
