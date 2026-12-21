"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Dumbbell,
  Flame,
  Award,
  ShieldCheck,
  Zap,
  LogOut,
  User,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";

const ICON_MAP = {
  Dumbbell,
  Flame,
  Award,
  ShieldCheck,
  Zap,
};

export function GymLogoBadge({ logoUrl, logoIcon = "Dumbbell", size = "md" }) {
  const Icon = ICON_MAP[logoIcon] || Dumbbell;
  const dim = size === "sm" ? "h-9 w-9" : "h-10 w-10";
  const iconDim = size === "sm" ? "h-4 w-4" : "h-5 w-5";

  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt="Gym Logo"
        className={`${dim} rounded-xl object-cover border border-orange-500/40 bg-slate-900`}
      />
    );
  }

  return (
    <div
      className={`flex ${dim} items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-slate-950 shadow-lg shadow-orange-500/20`}
    >
      <Icon className={iconDim} />
    </div>
  );
}

export default function Navbar({
  user,
  gymName = "IronPulse Fitness Club",
  logoUrl = "",
  logoIcon = "Dumbbell",
}) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <GymLogoBadge logoUrl={logoUrl} logoIcon={logoIcon} />
          <div>
            <span className="block text-base font-bold tracking-tight text-white">
              {gymName}
            </span>
            <span className="block text-[11px] font-medium uppercase tracking-wider text-orange-400">
              Strength &amp; Conditioning
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <Link
            href="/#about"
            className="text-sm font-medium text-slate-300 transition hover:text-white"
          >
            About
          </Link>
          <Link
            href="/#gallery"
            className="text-sm font-medium text-slate-300 transition hover:text-white"
          >
            Facilities
          </Link>
          <Link
            href="/#plans"
            className="text-sm font-medium text-slate-300 transition hover:text-white"
          >
            Plans &amp; Fees
          </Link>
          <Link
            href="/#contact"
            className="text-sm font-medium text-slate-300 transition hover:text-white"
          >
            Contact
          </Link>

          {user ? (
            <div className="flex items-center gap-3 pl-2">
              <Link
                href={user.role === "admin" ? "/admin" : "/member"}
                className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-orange-400"
              >
                {user.role === "admin" ? (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    Admin Dashboard
                  </>
                ) : (
                  <>
                    <User className="h-4 w-4" />
                    Member Portal
                  </>
                )}
              </Link>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3 pl-2">
              <Link
                href="/login"
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-orange-400"
              >
                Join Now
              </Link>
            </div>
          )}
        </nav>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg border border-slate-800 p-2 text-slate-300 md:hidden"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-800 bg-slate-950 px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <Link
              href="/#about"
              onClick={() => setMobileOpen(false)}
              className="text-sm font-medium text-slate-300"
            >
              About
            </Link>
            <Link
              href="/#gallery"
              onClick={() => setMobileOpen(false)}
              className="text-sm font-medium text-slate-300"
            >
              Facilities
            </Link>
            <Link
              href="/#plans"
              onClick={() => setMobileOpen(false)}
              className="text-sm font-medium text-slate-300"
            >
              Plans &amp; Fees
            </Link>
            <Link
              href="/#contact"
              onClick={() => setMobileOpen(false)}
              className="text-sm font-medium text-slate-300"
            >
              Contact
            </Link>
            <div className="mt-2 flex flex-col gap-2 border-t border-slate-800 pt-3">
              {user ? (
                <>
                  <Link
                    href={user.role === "admin" ? "/admin" : "/member"}
                    className="rounded-lg bg-orange-500 px-4 py-2 text-center text-sm font-semibold text-slate-950"
                  >
                    {user.role === "admin" ? "Admin Dashboard" : "Member Portal"}
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="rounded-lg border border-slate-700 px-4 py-2 text-center text-sm font-semibold text-slate-200"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    className="rounded-lg bg-orange-500 px-4 py-2 text-center text-sm font-semibold text-slate-950"
                  >
                    Join Now
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
