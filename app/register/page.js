"use client";

import Link from "next/link";
import Navbar from "@/components/Navbar";
import { ShieldCheck, ArrowRight } from "lucide-react";

export default function RegisterInfoPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <main className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-8 text-center shadow-2xl">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-orange-500/20 text-orange-400">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-white">
            Admin-Managed Registration
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            New members are registered directly by the gym admin at reception. Once
            registered, you will receive your unique{" "}
            <span className="font-mono font-bold text-orange-400">Member ID</span>{" "}
            (e.g. GYM001) and password to log in.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 py-3 text-sm font-bold text-slate-950 hover:bg-orange-400"
          >
            Go to Member Login
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </main>
    </div>
  );
}
