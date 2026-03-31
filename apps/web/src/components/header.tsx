"use client";
import Link from "next/link";

import { ModeToggle } from "./mode-toggle";
import UserMenu from "./user-menu";

export default function Header() {
  const links = [
    { to: "/dashboard", label: "Dashboard" },
    { to: "/dashboard/invoices", label: "Invoices" },
    { to: "/dashboard/settings", label: "Settings" },
  ] as const;

  return (
    <div>
      <div className="flex flex-row items-center justify-between px-4 py-2">
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="font-bold text-lg">
            InvoiceFast
          </Link>
          <nav className="flex gap-4 text-sm">
            {links.map(({ to, label }) => (
              <Link key={to} href={to}>
                {label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <ModeToggle />
          <UserMenu />
        </div>
      </div>
      <hr />
    </div>
  );
}
