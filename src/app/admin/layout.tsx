import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Admin · IntelliForge AI",
  robots: { index: false, follow: false },
};

const NAV = [
  { href: "/admin/waitlist", label: "Waitlist" },
  { href: "/admin/testimonials", label: "Testimonials" },
  { href: "/admin/partners", label: "Partners" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/50">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-lg font-bold">
              IntelliForge AI
            </Link>
            <span className="rounded-full border border-border px-3 py-1 text-xs font-medium text-muted">
              Admin
            </span>
          </div>
          <nav aria-label="Admin" className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="text-muted transition-colors hover:text-foreground">
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      {children}
    </div>
  );
}
