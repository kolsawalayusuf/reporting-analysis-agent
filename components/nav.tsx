import Link from "next/link";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/upload", label: "Upload" },
  { href: "/reports", label: "Reports" },
  { href: "/admin/users", label: "Users" },
  { href: "/settings", label: "Settings" }
];

export function Navigation() {
  return (
    <nav className="flex flex-col gap-1">
      {links.map((link) => (
        <Link
          className="rounded-md px-3 py-2 text-sm font-medium text-muted hover:bg-white hover:text-ink"
          href={link.href}
          key={link.href}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
