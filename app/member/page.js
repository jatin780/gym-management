"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import MemberIdCard from "@/components/MemberIdCard";
import QrScanner from "@/components/QrScanner";
import RazorpayCheckoutButton from "@/components/RazorpayCheckoutButton";
import {
  QrCode,
  CalendarCheck,
  Dumbbell,
  Utensils,
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  PlusCircle,
} from "lucide-react";

export default function MemberPortalPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [member, setMember] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [checkedInToday, setCheckedInToday] = useState(false);
  const [workouts, setWorkouts] = useState([]);
  const [diets, setDiets] = useState([]);
  const [workoutLogs, setWorkoutLogs] = useState([]);
  const [payments, setPayments] = useState([]);
  const [activeTab, setActiveTab] = useState("pass");
  const [scanResult, setScanResult] = useState(null);
  const [manualCode, setManualCode] = useState("");
  const [logForm, setLogForm] = useState({
    workoutTitle: "",
    duration: "45 mins",
    notes: "",
  });
  const [renewPlan, setRenewPlan] = useState("Monthly");
  const [renewMsg, setRenewMsg] = useState("");
  const [plans, setPlans] = useState([]);
  const [gymInfo, setGymInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  async function loadPortalData() {
    try {
      const authRes = await fetch("/api/auth/me");
      const authData = await authRes.json();
      if (!authData.user || authData.user.role !== "member") {
        router.push("/login");
        return;
      }
      setUser(authData.user);
      setMember(authData.member);

      const [attRes, routRes, logRes, payRes, planRes, infoRes] = await Promise.all([
        fetch("/api/attendance").then((r) => r.json()),
        fetch("/api/routines").then((r) => r.json()),
        fetch("/api/workout-logs").then((r) => r.json()),
        fetch("/api/payments").then((r) => r.json()),
        fetch("/api/plans").then((r) => r.json()),
        fetch("/api/gym-info").then((r) => r.json()),
      ]);

      if (attRes.records) setAttendance(attRes.records);
      setCheckedInToday(Boolean(attRes.checkedInToday));
      if (routRes.workouts) setWorkouts(routRes.workouts);
      if (routRes.diets) setDiets(routRes.diets);
      if (logRes.logs) setWorkoutLogs(logRes.logs);
      if (payRes.payments) setPayments(payRes.payments);
      if (planRes.plans) setPlans(planRes.plans);
      if (infoRes.gymInfo) setGymInfo(infoRes.gymInfo);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPortalData();
  }, []);

  async function handleSelfCheckIn(qrData) {
    setScanResult(null);
    try {
      const res = await fetch("/api/attendance/self-checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ qrData }),
      });
      const data = await res.json();
      if (res.ok) {
        setScanResult({ type: "success", message: data.message });
        setCheckedInToday(true);
        loadPortalData();
      } else {
        setScanResult({ type: "error", message: data.error });
      }
    } catch {
      setScanResult({ type: "error", message: "Failed to check in." });
    }
  }

  async function handleLogWorkout(e) {
    e.preventDefault();
    if (!logForm.workoutTitle) return;
    const res = await fetch("/api/workout-logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(logForm),
    });
    if (res.ok) {
      setLogForm({ workoutTitle: "", duration: "45 mins", notes: "" });
      loadPortalData();
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center">
        Loading Member Portal...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar
        user={user}
        gymName={gymInfo?.name}
        logoUrl={gymInfo?.logoUrl}
        logoIcon={gymInfo?.logoIcon}
      />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* Header */}
        <div className="no-print mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-white sm:text-3xl">
              Welcome, {member?.name}
            </h1>
            <p className="text-sm text-slate-400">
              Member ID:{" "}
              <span className="font-mono font-semibold text-orange-400">
                {member?.memberId}
              </span>{" "}
              • Goal: {member?.goal}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold ${
                checkedInToday
                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                  : "bg-slate-800 text-slate-300 border border-slate-700"
              }`}
            >
              <CalendarCheck className="h-4 w-4" />
              {checkedInToday ? "Checked In Today (PRESENT)" : "Not Checked In Today"}
            </span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="no-print mb-8 flex flex-wrap gap-2 border-b border-slate-800 pb-4">
          {[
            { id: "pass", label: "QR Pass & Check-In", icon: QrCode },
            { id: "workouts", label: "Workouts & Logs", icon: Dumbbell },
            { id: "diet", label: "Diet Plans", icon: Utensils },
            { id: "fees", label: "Fees & Payments", icon: CreditCard },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  activeTab === tab.id
                    ? "bg-orange-500 text-slate-950"
                    : "bg-slate-900 text-slate-300 hover:bg-slate-800"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: QR Pass & Self Check-In */}
        {activeTab === "pass" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <h2 className="no-print mb-4 text-lg font-bold text-white">
                Your Digital Membership Card
              </h2>
              <MemberIdCard
                member={member}
                gymName={gymInfo?.name || "IRONPULSE FITNESS CLUB"}
                logoUrl={gymInfo?.logoUrl}
                logoIcon={gymInfo?.logoIcon}
              />
            </div>

            <div className="no-print space-y-6 lg:col-span-6">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
                <h2 className="text-lg font-bold text-white">
                  Self-Service Entrance Check-In
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Arrived at the gym? Scan the Gym Entrance QR displayed at the reception desk
                  to mark your attendance PRESENT automatically.
                </p>

                <div className="mt-4">
                  <QrScanner
                    scannerId="member-self-qr-reader"
                    buttonLabel="Scan Gym Entrance QR"
                    onScan={(text) => handleSelfCheckIn(text)}
                  />
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (manualCode) handleSelfCheckIn(manualCode);
                  }}
                  className="mt-4 flex gap-2 border-t border-slate-800 pt-4"
                >
                  <input
                    type="text"
                    value={manualCode}
                    onChange={(e) => setManualCode(e.target.value)}
                    placeholder="Or paste Entrance QR code payload..."
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-orange-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700"
                  >
                    Submit
                  </button>
                </form>

                {scanResult && (
                  <div
                    className={`mt-4 flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${
                      scanResult.type === "success"
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                        : "border-rose-500/40 bg-rose-500/10 text-rose-300"
                    }`}
                  >
                    {scanResult.type === "success" ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    )}
                    <span>{scanResult.message}</span>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
                <h3 className="mb-3 text-base font-bold text-white">
                  Recent Attendance History
                </h3>
                {attendance.length === 0 ? (
                  <p className="text-sm text-slate-400">No attendance records yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                        <tr>
                          <th className="py-2">Date</th>
                          <th className="py-2">Check-In</th>
                          <th className="py-2">Method</th>
                          <th className="py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {attendance.map((rec) => (
                          <tr key={rec._id}>
                            <td className="py-2.5 font-mono text-xs text-slate-300">
                              {rec.date}
                            </td>
                            <td className="py-2.5 text-slate-200">{rec.checkInTime}</td>
                            <td className="py-2.5 text-xs text-slate-400">{rec.method}</td>
                            <td className="py-2.5">
                              <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-400">
                                {rec.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Workouts & Logs */}
        {activeTab === "workouts" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <h2 className="text-lg font-bold text-white">Weekly Workout Schedule</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {workouts.map((w) => (
                  <div
                    key={w._id}
                    className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-md bg-orange-500/15 px-2.5 py-1 text-xs font-bold text-orange-400">
                        {w.day}
                      </span>
                      <span className="text-xs text-slate-400">{w.duration}</span>
                    </div>
                    <h3 className="mt-2 font-bold text-white">{w.title}</h3>
                    <ul className="mt-3 space-y-1.5 text-xs text-slate-300">
                      {(w.exercises || []).map((ex, i) => (
                        <li key={i} className="flex justify-between border-b border-slate-800/60 pb-1">
                          <span>{ex.name}</span>
                          <span className="font-mono text-slate-400">
                            {ex.sets}×{ex.reps}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-6 lg:col-span-5">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
                <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-white">
                  <PlusCircle className="h-4 w-4 text-orange-400" />
                  Log Today&apos;s Workout
                </h3>
                <form onSubmit={handleLogWorkout} className="space-y-3">
                  <input
                    type="text"
                    required
                    value={logForm.workoutTitle}
                    onChange={(e) =>
                      setLogForm({ ...logForm, workoutTitle: e.target.value })
                    }
                    placeholder="e.g. Push Day — Bench 70kg"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={logForm.duration}
                    onChange={(e) =>
                      setLogForm({ ...logForm, duration: e.target.value })
                    }
                    placeholder="Duration (e.g. 55 mins)"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                  />
                  <textarea
                    rows={2}
                    value={logForm.notes}
                    onChange={(e) => setLogForm({ ...logForm, notes: e.target.value })}
                    placeholder="PRs, energy level, or coach notes..."
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-orange-400"
                  >
                    Save Workout Record
                  </button>
                </form>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
                <h3 className="mb-3 text-base font-bold text-white">My Workout Records</h3>
                {workoutLogs.length === 0 ? (
                  <p className="text-sm text-slate-400">No workouts logged yet.</p>
                ) : (
                  <div className="space-y-3">
                    {workoutLogs.map((l) => (
                      <div
                        key={l._id}
                        className="rounded-xl border border-slate-800 bg-slate-950 p-3.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-white">
                            {l.workoutTitle}
                          </span>
                          <span className="font-mono text-xs text-slate-400">{l.date}</span>
                        </div>
                        <p className="mt-1 text-xs text-orange-400">{l.duration}</p>
                        {l.notes && (
                          <p className="mt-1 text-xs text-slate-400">{l.notes}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: Diet Plans */}
        {activeTab === "diet" && (
          <div className="grid gap-6 md:grid-cols-2">
            {diets.map((d) => (
              <div
                key={d._id}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold text-white">{d.goal}</h3>
                  <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-400">
                    {d.calories}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-orange-400">{d.macros}</p>
                <div className="mt-5 space-y-3">
                  {(d.meals || []).map((meal, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-slate-800 bg-slate-950 p-3.5"
                    >
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        {meal.time}
                      </p>
                      <p className="mt-1 text-sm text-slate-200">{meal.items}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 4: Fees & Payments */}
        {activeTab === "fees" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-white">
                    Current Plan: {member?.plan}
                  </h2>
                  <p className="text-sm text-slate-400">
                    Valid Until:{" "}
                    <span className="font-semibold text-white">{member?.expiryDate}</span>
                  </p>
                </div>
                <span className="rounded-full bg-orange-500/20 px-4 py-1.5 text-xs font-bold uppercase text-orange-400">
                  Status: {member?.membershipStatus}
                </span>
              </div>

              <div className="mb-6 rounded-xl border border-slate-800 bg-slate-950 p-4">
                <h3 className="text-sm font-bold text-white">
                  Renew or Upgrade Membership Online (Razorpay)
                </h3>
                {renewMsg && (
                  <p className="mt-2 rounded-lg bg-emerald-500/15 px-3 py-2 text-xs text-emerald-300">
                    {renewMsg}
                  </p>
                )}
                <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <select
                    value={renewPlan}
                    onChange={(e) => setRenewPlan(e.target.value)}
                    className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white"
                  >
                    {plans.length > 0 ? (
                      plans.map((p) => (
                        <option key={p.name} value={p.name}>
                          {p.name} — ₹{Number(p.price).toLocaleString("en-IN")}
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="Monthly">Monthly — ₹1,500</option>
                        <option value="Quarterly">Quarterly — ₹4,000</option>
                        <option value="Yearly">Yearly — ₹13,500</option>
                      </>
                    )}
                  </select>
                  <div className="sm:w-64">
                    <RazorpayCheckoutButton
                      plan={renewPlan}
                      prefill={{
                        name: member?.name,
                        email: member?.email,
                        phone: member?.phone,
                      }}
                      buttonText={`Pay & Renew (${renewPlan})`}
                      onSuccess={async (paymentDetails) => {
                        const res = await fetch("/api/payments/verify", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            ...paymentDetails,
                            plan: renewPlan,
                            purpose: "renewal",
                          }),
                        });
                        const data = await res.json();
                        if (res.ok) {
                          setRenewMsg(data.message);
                          loadPortalData();
                        } else {
                          setRenewMsg(data.error || "Payment verification failed.");
                        }
                      }}
                      onError={(err) => setRenewMsg(err)}
                    />
                  </div>
                </div>
              </div>

              <h3 className="mb-3 text-base font-bold text-white">Payment History</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                    <tr>
                      <th className="py-2.5">Plan</th>
                      <th className="py-2.5">Amount</th>
                      <th className="py-2.5">Method</th>
                      <th className="py-2.5">Paid Date</th>
                      <th className="py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {payments.map((p) => (
                      <tr key={p._id}>
                        <td className="py-3 font-medium text-white">{p.plan}</td>
                        <td className="py-3 text-slate-200">
                          ₹{Number(p.amount).toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 text-slate-400">{p.method}</td>
                        <td className="py-3 font-mono text-xs text-slate-400">
                          {p.paidDate || "-"}
                        </td>
                        <td className="py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              p.status === "Paid"
                                ? "bg-emerald-500/20 text-emerald-400"
                                : p.status === "Pending"
                                ? "bg-amber-500/20 text-amber-400"
                                : "bg-rose-500/20 text-rose-400"
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
