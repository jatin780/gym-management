"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { ShieldCheck, User, Lock, Mail, ArrowRight } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [loginType, setLoginType] = useState("member");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    // Keep member/admin logged in if they navigate back to /login without logging out
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (data?.user?.role === "admin") {
          router.replace("/admin");
          return;
        }
        if (data?.user?.role === "member") {
          router.replace("/member");
          return;
        }
        const savedId =
          typeof window !== "undefined"
            ? localStorage.getItem("gym_saved_member_id")
            : "";
        if (savedId) {
          setIdentifier(savedId);
        }
        setCheckingSession(false);
      })
      .catch(() => setCheckingSession(false));
  }, [router]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password, loginType }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login failed");
        setLoading(false);
        return;
      }
      if (typeof window !== "undefined") {
        if (data.user.role === "member" && data.user.memberId) {
          localStorage.setItem("gym_saved_member_id", data.user.memberId);
        } else {
          localStorage.removeItem("gym_saved_member_id");
        }
      }
      router.replace(data.user.role === "admin" ? "/admin" : "/member");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center">
        Checking saved session...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <main className="mx-auto flex max-w-md flex-col justify-center px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl sm:p-8">
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-bold text-white">Welcome Back</h1>
            <p className="mt-1 text-sm text-slate-400">
              Sign in with your Member ID or Admin account
            </p>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl bg-slate-950 p-1.5">
            <button
              type="button"
              onClick={() => {
                setLoginType("member");
                setError("");
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${
                loginType === "member"
                  ? "bg-orange-500 text-slate-950"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <User className="h-4 w-4" />
              Member Login
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginType("admin");
                setError("");
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${
                loginType === "admin"
                  ? "bg-orange-500 text-slate-950"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              Admin Login
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                {loginType === "admin"
                  ? "Admin Email"
                  : "Member ID (e.g. GYM001) or Email"}
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={
                    loginType === "admin" ? "Enter admin email" : "Enter Member ID (GYM001)"
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 py-3 text-sm font-bold text-slate-950 transition hover:bg-orange-400 disabled:opacity-60"
            >
              {loading
                ? "Signing in..."
                : loginType === "admin"
                ? "Sign In as Admin"
                : "Sign In as Member"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-400">
            New member? Please contact the gym admin at reception to receive your{" "}
            <span className="text-orange-400 font-semibold">Member ID</span> &amp;
            password.
          </p>
        </div>
      </main>
    </div>
  );
}
