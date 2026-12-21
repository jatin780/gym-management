"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import RazorpayCheckoutButton from "@/components/RazorpayCheckoutButton";
import {
  UserPlus,
  MailCheck,
  CreditCard,
  ArrowRight,
  CheckCircle2,
  ArrowLeft,
} from "lucide-react";

const DEFAULT_PLANS = [
  { name: "Monthly", price: 1500, durationDays: 30 },
  { name: "Quarterly", price: 4000, durationDays: 90 },
  { name: "Yearly", price: 13500, durationDays: 365 },
];

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState(1); // 1: Details, 2: Gmail OTP, 3: Payment
  const [plans, setPlans] = useState(DEFAULT_PLANS);
  const [gymInfo, setGymInfo] = useState(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    plan: "Monthly",
    goal: "Muscle Gain",
    password: "",
  });

  useEffect(() => {
    Promise.all([
      fetch("/api/plans").then((r) => r.json()),
      fetch("/api/gym-info").then((r) => r.json()),
    ])
      .then(([pData, iData]) => {
        if (pData?.plans?.length) setPlans(pData.plans);
        if (iData?.gymInfo) setGymInfo(iData.gymInfo);
      })
      .catch(() => {});
  }, []);

  const selectedPlanObj =
    plans.find((p) => p.name === form.plan) || plans[0] || DEFAULT_PLANS[0];
  const [otp, setOtp] = useState("");
  const [devOtpHint, setDevOtpHint] = useState("");
  const [otpInfoMsg, setOtpInfoMsg] = useState("");
  const [otpVerificationToken, setOtpVerificationToken] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSendOtp(e) {
    if (e) e.preventDefault();
    setError("");
    setOtpInfoMsg("");
    setDevOtpHint("");
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email, name: form.name }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send OTP.");
        setLoading(false);
        return;
      }
      setOtpInfoMsg(data.message);
      if (data.devOtp) setDevOtpHint(data.devOtp);
      setStep(2);
    } catch {
      setError("Network error while sending OTP.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email, otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "OTP verification failed.");
        setLoading(false);
        return;
      }
      setOtpVerificationToken(data.otpVerificationToken);
      setStep(3);
    } catch {
      setError("Network error verifying OTP.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCompleteRegistration(paymentDetails) {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          otpVerificationToken,
          paymentDetails,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        setLoading(false);
        return;
      }
      router.push("/member");
      router.refresh();
    } catch {
      setError("Network error completing registration.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar
        gymName={gymInfo?.name}
        logoUrl={gymInfo?.logoUrl}
        logoIcon={gymInfo?.logoIcon}
      />
      <main className="mx-auto max-w-lg px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500/20 text-orange-400">
              {step === 1 ? (
                <UserPlus className="h-5 w-5" />
              ) : step === 2 ? (
                <MailCheck className="h-5 w-5" />
              ) : (
                <CreditCard className="h-5 w-5" />
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Member Registration</h1>
              <p className="text-xs text-slate-400">
                Step {step} of 3 —{" "}
                {step === 1
                  ? "Details & Plan"
                  : step === 2
                  ? "Gmail OTP Verification"
                  : "Membership Payment"}
              </p>
            </div>
          </div>

          {/* Stepper */}
          <div className="mb-6 grid grid-cols-3 gap-2">
            {["1. Details", "2. Gmail OTP", "3. Payment"].map((label, idx) => {
              const s = idx + 1;
              return (
                <div
                  key={label}
                  className={`rounded-lg py-1.5 text-center text-xs font-bold ${
                    step === s
                      ? "bg-orange-500 text-slate-950"
                      : step > s
                      ? "bg-emerald-500/20 text-emerald-400"
                      : "bg-slate-950 text-slate-500"
                  }`}
                >
                  {label}
                </div>
              );
            })}
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
              {error}
            </div>
          )}

          {/* STEP 1: DETAILS */}
          {step === 1 && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Jatin Sharma"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Gmail / Email
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@gmail.com"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="9876543210"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Membership Plan
                  </label>
                  <select
                    value={form.plan}
                    onChange={(e) => setForm({ ...form, plan: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                  >
                    {plans.map((p) => (
                      <option key={p.name} value={p.name}>
                        {p.name} — ₹{Number(p.price).toLocaleString("en-IN")} (
                        {p.durationDays} Days)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Fitness Goal
                  </label>
                  <select
                    value={form.goal}
                    onChange={(e) => setForm({ ...form, goal: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                  >
                    <option value="Muscle Gain">Muscle Gain</option>
                    <option value="Fat Loss">Fat Loss</option>
                    <option value="Strength & Conditioning">
                      Strength &amp; Conditioning
                    </option>
                    <option value="General Fitness">General Fitness</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Create Password (min 6 chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 py-3 text-sm font-bold text-slate-950 transition hover:bg-orange-400 disabled:opacity-60"
              >
                {loading ? "Sending OTP..." : "Send OTP to Gmail"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}

          {/* STEP 2: GMAIL OTP VERIFICATION */}
          {step === 2 && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              {otpInfoMsg && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
                  {otpInfoMsg}
                </div>
              )}
              {devOtpHint && (
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
                  Dev OTP (add <code>GMAIL_USER</code> &amp;{" "}
                  <code>GMAIL_APP_PASSWORD</code> in <code>.env.local</code> for live
                  Gmail):{" "}
                  <strong className="font-mono text-base text-orange-400">
                    {devOtpHint}
                  </strong>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Enter 6-Digit OTP sent to {form.email}
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="123456"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-center font-mono text-xl tracking-[0.4em] text-white focus:border-orange-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-500 py-3 text-sm font-bold text-slate-950 transition hover:bg-orange-400 disabled:opacity-60"
              >
                {loading ? "Verifying..." : "Verify OTP & Continue to Payment"}
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1 text-slate-400 hover:text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Edit Details
                </button>
                <button
                  type="button"
                  onClick={() => handleSendOtp()}
                  className="font-semibold text-orange-400 hover:underline"
                >
                  Resend OTP
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: PAYMENT GATEWAY */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Gmail verified ({form.email})</span>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Member Name</span>
                  <span className="font-semibold text-white">{form.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Selected Plan</span>
                  <span className="font-semibold text-orange-400">{form.plan}</span>
                </div>
                <div className="flex justify-between border-t border-slate-800 pt-2">
                  <span className="text-slate-300 font-semibold">Total Payable</span>
                  <span className="text-xl font-extrabold text-white">
                    ₹{Number(selectedPlanObj.price).toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              <RazorpayCheckoutButton
                plan={form.plan}
                prefill={{ name: form.name, email: form.email, phone: form.phone }}
                buttonText={`Pay ₹${Number(selectedPlanObj.price).toLocaleString(
                  "en-IN"
                )} & Activate QR Pass`}
                disabled={loading}
                onSuccess={handleCompleteRegistration}
                onError={(msg) => setError(msg)}
              />
            </div>
          )}

          <p className="mt-5 text-center text-sm text-slate-400">
            Already registered?{" "}
            <Link href="/login" className="font-semibold text-orange-400 hover:underline">
              Sign in here
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
