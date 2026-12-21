"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import QrScanner from "@/components/QrScanner";
import MemberIdCard from "@/components/MemberIdCard";
import {
  QrCode,
  Users,
  CreditCard,
  Dumbbell,
  Settings,
  CheckCircle2,
  XCircle,
  UserPlus,
  Search,
  Printer,
  Copy,
  Trash2,
  Eye,
} from "lucide-react";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState("attendance");
  const [loading, setLoading] = useState(true);

  // Attendance state
  const [summary, setSummary] = useState({ present: 0, absent: 0, total: 0, date: "" });
  const [todayRoster, setTodayRoster] = useState([]);
  const [reportRecords, setReportRecords] = useState([]);
  const [reportRange, setReportRange] = useState("today");
  const [scanResult, setScanResult] = useState(null);
  const [manualMemberId, setManualMemberId] = useState("");
  const [entranceQr, setEntranceQr] = useState({ qrDataUrl: "", entranceCode: "" });

  // Members state
  const [members, setMembers] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMemberForCard, setSelectedMemberForCard] = useState(null);
  const [newMember, setNewMember] = useState({
    name: "",
    phone: "",
    email: "",
    plan: "Monthly",
    goal: "Muscle Gain",
    paymentStatus: "Paid",
  });
  const [memberMsg, setMemberMsg] = useState("");

  // Payments & Plans state
  const [plans, setPlans] = useState([]);
  const [planMsg, setPlanMsg] = useState("");
  const [payments, setPayments] = useState([]);
  const [paymentForm, setPaymentForm] = useState({
    memberId: "",
    plan: "Monthly",
    method: "UPI",
    status: "Paid",
  });

  // Routines & Logs state
  const [workouts, setWorkouts] = useState([]);
  const [diets, setDiets] = useState([]);
  const [workoutLogs, setWorkoutLogs] = useState([]);
  const [newWorkout, setNewWorkout] = useState({
    day: "Sunday",
    title: "",
    duration: "45 mins",
    exerciseName: "",
    sets: "3",
    reps: "12",
  });

  // Gym Info state
  const [gymInfo, setGymInfo] = useState(null);
  const [infoSavedMsg, setInfoSavedMsg] = useState("");
  const [adminCreds, setAdminCreds] = useState({
    newName: "",
    newEmail: "",
    currentPassword: "",
    newPassword: "",
  });
  const [credsMsg, setCredsMsg] = useState(null);

  async function loadAll(range = reportRange) {
    try {
      const authRes = await fetch("/api/auth/me");
      const authData = await authRes.json();
      if (!authData.user || authData.user.role !== "admin") {
        router.push("/login");
        return;
      }
      setUser(authData.user);
      setAdminCreds((prev) => ({
        ...prev,
        newName: prev.newName || authData.user.name || "",
        newEmail: prev.newEmail || authData.user.email || "",
      }));

      const [attData, memData, payData, planData, routData, logData, infoData, entData] =
        await Promise.all([
          fetch(`/api/attendance?range=${range}`).then((r) => r.json()),
          fetch("/api/members").then((r) => r.json()),
          fetch("/api/payments").then((r) => r.json()),
          fetch("/api/plans").then((r) => r.json()),
          fetch("/api/routines").then((r) => r.json()),
          fetch("/api/workout-logs").then((r) => r.json()),
          fetch("/api/gym-info").then((r) => r.json()),
          fetch("/api/attendance/entrance-qr").then((r) => r.json()),
        ]);

      if (attData.summary) setSummary(attData.summary);
      if (attData.todayRoster) setTodayRoster(attData.todayRoster);
      if (attData.reportRecords) setReportRecords(attData.reportRecords);
      if (memData.members) setMembers(memData.members);
      if (payData.payments) setPayments(payData.payments);
      if (planData.plans) setPlans(planData.plans);
      if (routData.workouts) setWorkouts(routData.workouts);
      if (routData.diets) setDiets(routData.diets);
      if (logData.logs) setWorkoutLogs(logData.logs);
      if (infoData.gymInfo) setGymInfo(infoData.gymInfo);
      if (entData.qrDataUrl) setEntranceQr(entData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleAdminScan(qrData, memberIdFallback = "") {
    setScanResult(null);
    const res = await fetch("/api/attendance/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ qrData, memberIdFallback }),
    });
    const data = await res.json();
    if (res.ok) {
      setScanResult({
        type: "success",
        message: data.message,
        member: data.member,
        attendance: data.attendance,
      });
      setManualMemberId("");
      loadAll();
    } else {
      setScanResult({
        type: "error",
        message: data.error,
        member: data.member,
      });
    }
  }

  async function handleAddMember(e) {
    e.preventDefault();
    setMemberMsg("");
    const res = await fetch("/api/members", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newMember),
    });
    const data = await res.json();
    if (res.ok) {
      setMemberMsg(`Added ${data.member.name} (${data.member.memberId}) with QR pass!`);
      setNewMember({
        name: "",
        phone: "",
        email: "",
        plan: "Monthly",
        goal: "Muscle Gain",
        paymentStatus: "Paid",
      });
      loadAll();
    } else {
      setMemberMsg(data.error || "Failed to add member.");
    }
  }

  async function handleDeleteMember(memberId) {
    await fetch(`/api/members/${memberId}`, { method: "DELETE" });
    loadAll();
  }

  async function handleToggleStatus(member) {
    const nextStatus = member.membershipStatus === "active" ? "expired" : "active";
    await fetch(`/api/members/${member.memberId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ membershipStatus: nextStatus }),
    });
    loadAll();
  }

  async function handleRecordPayment(e) {
    e.preventDefault();
    const res = await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(paymentForm),
    });
    if (res.ok) {
      setPaymentForm({ memberId: "", plan: "Monthly", method: "UPI", status: "Paid" });
      loadAll();
    }
  }

  async function handleMarkPaid(paymentId) {
    await fetch(`/api/payments/${paymentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "Paid" }),
    });
    loadAll();
  }

  async function handleAddWorkout(e) {
    e.preventDefault();
    const res = await fetch("/api/routines", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "workout",
        day: newWorkout.day,
        title: newWorkout.title,
        duration: newWorkout.duration,
        level: "All Levels",
        exercises: newWorkout.exerciseName
          ? [
              {
                name: newWorkout.exerciseName,
                sets: newWorkout.sets,
                reps: newWorkout.reps,
                rest: "60s",
              },
            ]
          : [],
      }),
    });
    if (res.ok) {
      setNewWorkout({
        day: "Sunday",
        title: "",
        duration: "45 mins",
        exerciseName: "",
        sets: "3",
        reps: "12",
      });
      loadAll();
    }
  }

  async function handleSaveGymInfo(e) {
    e.preventDefault();
    setInfoSavedMsg("");
    const res = await fetch("/api/gym-info", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(gymInfo),
    });
    if (res.ok) {
      setInfoSavedMsg("Gym details, icon & owner info updated successfully!");
      loadAll();
    }
  }

  async function handleSavePlan(planObj) {
    setPlanMsg("");
    const res = await fetch("/api/plans", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(planObj),
    });
    if (res.ok) {
      setPlanMsg(`${planObj.name} plan updated to ₹${Number(planObj.price).toLocaleString("en-IN")}!`);
      loadAll();
    }
  }

  function handleLogoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setGymInfo({ ...gymInfo, logoUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleChangeAdminCreds(e) {
    e.preventDefault();
    setCredsMsg(null);
    const res = await fetch("/api/auth/change-admin-credentials", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(adminCreds),
    });
    const data = await res.json();
    if (res.ok) {
      setCredsMsg({ type: "success", text: data.message });
      setAdminCreds((prev) => ({ ...prev, currentPassword: "", newPassword: "" }));
      loadAll();
    } else {
      setCredsMsg({ type: "error", text: data.error || "Failed to update credentials." });
    }
  }

  const filteredMembers = members.filter(
    (m) =>
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.memberId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.phone || "").includes(searchQuery)
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center">
        Loading Admin Dashboard...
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

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="no-print mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-white sm:text-3xl">
              Admin Management Console
            </h1>
            <p className="text-sm text-slate-400">
              QR Attendance Scanner, Member Directory, Fees, Workouts &amp; Gym Settings
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { id: "attendance", label: "QR Attendance", icon: QrCode },
              { id: "members", label: "Members", icon: Users },
              { id: "fees", label: "Fees & Plans", icon: CreditCard },
              { id: "routines", label: "Workouts & Diet", icon: Dumbbell },
              { id: "info", label: "Gym Info", icon: Settings },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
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
        </div>

        {/* TAB 1: QR ATTENDANCE */}
        {activeTab === "attendance" && (
          <div className="space-y-8">
            {/* Today's Attendance KPIs */}
            <div className="no-print grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Present Today
                </p>
                <p className="mt-2 text-4xl font-extrabold text-white">
                  {summary.present}
                </p>
              </div>
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-rose-400">
                  Absent Today
                </p>
                <p className="mt-2 text-4xl font-extrabold text-white">
                  {summary.absent}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-700 bg-slate-900 p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Total Members
                </p>
                <p className="mt-2 text-4xl font-extrabold text-white">
                  {summary.total}
                </p>
              </div>
            </div>

            {/* Dual QR Tools: Admin Scanner + Entrance QR Display */}
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="no-print rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-7">
                <h2 className="text-lg font-bold text-white">
                  Option 1: Admin QR Scanner (Scan Member Card)
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Scan a member&apos;s QR code using your laptop or mobile camera. Expired
                  memberships and duplicate daily check-ins are automatically blocked.
                </p>

                <div className="mt-4">
                  <QrScanner
                    scannerId="admin-qr-reader"
                    buttonLabel="Open Staff QR Scanner"
                    onScan={(text) => handleAdminScan(text)}
                  />
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (manualMemberId) handleAdminScan(null, manualMemberId);
                  }}
                  className="mt-4 flex gap-2 border-t border-slate-800 pt-4"
                >
                  <input
                    type="text"
                    value={manualMemberId}
                    onChange={(e) => setManualMemberId(e.target.value)}
                    placeholder="Manual check-in by Member ID (e.g. GYM003)"
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-orange-400"
                  >
                    Mark Present
                  </button>
                </form>

                {scanResult && (
                  <div
                    className={`mt-4 rounded-xl border p-4 ${
                      scanResult.type === "success"
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                        : "border-rose-500/40 bg-rose-500/10 text-rose-300"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {scanResult.type === "success" ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                      ) : (
                        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                      )}
                      <div>
                        <p className="font-bold">{scanResult.message}</p>
                        {scanResult.member && (
                          <p className="mt-1 text-xs opacity-90">
                            Member: {scanResult.member.name} ({scanResult.member.memberId}) •
                            Plan: {scanResult.member.plan}
                            {scanResult.attendance?.checkInTime &&
                              ` • Check-In: ${scanResult.attendance.checkInTime}`}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Option 2/3: Gym Entrance QR Poster */}
              <div className="print-only-card rounded-2xl border border-slate-800 bg-slate-900/70 p-6 text-center lg:col-span-5">
                <h2 className="text-lg font-bold text-white">
                  Option 2: Gym Entrance Self-Check-In QR
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Display or print this QR at your reception desk so members can scan it from
                  their own Member Portal.
                </p>
                <div className="mx-auto mt-5 inline-block rounded-2xl bg-white p-4">
                  {entranceQr.qrDataUrl ? (
                    <img
                      src={entranceQr.qrDataUrl}
                      alt="Gym Entrance QR Code"
                      className="h-48 w-48"
                    />
                  ) : (
                    <div className="flex h-48 w-48 items-center justify-center text-xs text-slate-500">
                      Loading Entrance QR...
                    </div>
                  )}
                </div>
                <div className="no-print mt-4 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      navigator.clipboard?.writeText(entranceQr.entranceCode || "")
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                  >
                    <Copy className="h-3.5 w-3.5 text-orange-400" />
                    Copy QR Payload
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700"
                  >
                    <Printer className="h-3.5 w-3.5 text-orange-400" />
                    Print Entrance Poster
                  </button>
                </div>
              </div>
            </div>

            {/* Today's Roster & Reports */}
            <div className="no-print grid gap-8 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
                <h3 className="mb-4 text-base font-bold text-white">
                  Today&apos;s Attendance Roster ({summary.date})
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                      <tr>
                        <th className="py-2">Member ID</th>
                        <th className="py-2">Name</th>
                        <th className="py-2">Time</th>
                        <th className="py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {todayRoster.map((row) => (
                        <tr key={row.memberId}>
                          <td className="py-2.5 font-mono text-xs text-orange-400">
                            {row.memberId}
                          </td>
                          <td className="py-2.5 font-medium text-white">{row.name}</td>
                          <td className="py-2.5 text-xs text-slate-400">
                            {row.checkInTime}
                          </td>
                          <td className="py-2.5">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                row.status === "Present"
                                  ? "bg-emerald-500/20 text-emerald-400"
                                  : "bg-rose-500/20 text-rose-400"
                              }`}
                            >
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-base font-bold text-white">Attendance Reports</h3>
                  <div className="flex gap-1.5">
                    {["today", "week", "month"].map((r) => (
                      <button
                        key={r}
                        onClick={() => {
                          setReportRange(r);
                          loadAll(r);
                        }}
                        className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize ${
                          reportRange === r
                            ? "bg-orange-500 text-slate-950"
                            : "bg-slate-800 text-slate-300"
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="max-h-72 overflow-y-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                      <tr>
                        <th className="py-2">Date</th>
                        <th className="py-2">Member</th>
                        <th className="py-2">Time</th>
                        <th className="py-2">Method</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {reportRecords.map((rec) => (
                        <tr key={rec._id}>
                          <td className="py-2 font-mono text-xs text-slate-400">
                            {rec.date}
                          </td>
                          <td className="py-2 text-white">
                            {rec.memberName}{" "}
                            <span className="font-mono text-xs text-orange-400">
                              ({rec.memberId})
                            </span>
                          </td>
                          <td className="py-2 text-xs text-slate-300">
                            {rec.checkInTime}
                          </td>
                          <td className="py-2 text-xs text-slate-400">{rec.method}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: MEMBERS */}
        {activeTab === "members" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="no-print rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-4">
              <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-white">
                <UserPlus className="h-5 w-5 text-orange-400" />
                Add Gym Member
              </h2>
              {memberMsg && (
                <p className="mb-3 rounded-lg bg-emerald-500/15 px-3 py-2 text-xs text-emerald-300">
                  {memberMsg}
                </p>
              )}
              <form onSubmit={handleAddMember} className="space-y-3">
                <input
                  type="text"
                  required
                  value={newMember.name}
                  onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                  placeholder="Full Name"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                />
                <input
                  type="tel"
                  required
                  value={newMember.phone}
                  onChange={(e) => setNewMember({ ...newMember, phone: e.target.value })}
                  placeholder="Phone Number"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                />
                <input
                  type="email"
                  value={newMember.email}
                  onChange={(e) => setNewMember({ ...newMember, email: e.target.value })}
                  placeholder="Email (optional)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                />
                <select
                  value={newMember.plan}
                  onChange={(e) => setNewMember({ ...newMember, plan: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                >
                  {plans.map((p) => (
                    <option key={p.name} value={p.name}>
                      {p.name} (₹{Number(p.price).toLocaleString("en-IN")})
                    </option>
                  ))}
                </select>
                <select
                  value={newMember.paymentStatus}
                  onChange={(e) =>
                    setNewMember({ ...newMember, paymentStatus: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                >
                  <option value="Paid">Payment: Paid</option>
                  <option value="Pending">Payment: Pending</option>
                </select>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-orange-400"
                >
                  Create Member &amp; QR ID
                </button>
              </form>
            </div>

            <div className="space-y-6 lg:col-span-8">
              <div className="no-print rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
                <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <h2 className="text-lg font-bold text-white">
                    Registered Members ({members.length})
                  </h2>
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search ID, name, phone..."
                      className="rounded-xl border border-slate-700 bg-slate-950 py-2 pl-9 pr-4 text-sm text-white focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                      <tr>
                        <th className="py-2">ID</th>
                        <th className="py-2">Name</th>
                        <th className="py-2">Plan</th>
                        <th className="py-2">Expiry</th>
                        <th className="py-2">Status</th>
                        <th className="py-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {filteredMembers.map((m) => (
                        <tr key={m.memberId}>
                          <td className="py-3 font-mono text-xs font-bold text-orange-400">
                            {m.memberId}
                          </td>
                          <td className="py-3">
                            <p className="font-semibold text-white">{m.name}</p>
                            <p className="text-xs text-slate-400">{m.phone}</p>
                          </td>
                          <td className="py-3 text-slate-300">{m.plan}</td>
                          <td className="py-3 font-mono text-xs text-slate-400">
                            {m.expiryDate}
                          </td>
                          <td className="py-3">
                            <button
                              onClick={() => handleToggleStatus(m)}
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                m.membershipStatus === "active"
                                  ? "bg-emerald-500/20 text-emerald-400"
                                  : "bg-rose-500/20 text-rose-400"
                              }`}
                            >
                              {m.membershipStatus}
                            </button>
                          </td>
                          <td className="py-3 text-right">
                            <div className="inline-flex gap-2">
                              <button
                                onClick={() => setSelectedMemberForCard(m)}
                                title="View QR ID Card"
                                className="rounded-lg bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
                              >
                                <Eye className="h-4 w-4 text-orange-400" />
                              </button>
                              <button
                                onClick={() => handleDeleteMember(m.memberId)}
                                title="Delete Member"
                                className="rounded-lg bg-slate-800 p-1.5 text-rose-400 hover:bg-rose-500/20"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {selectedMemberForCard && (
                <div className="rounded-2xl border border-orange-500/40 bg-slate-900 p-6">
                  <div className="no-print mb-4 flex items-center justify-between">
                    <h3 className="text-base font-bold text-white">
                      Member QR Card Preview — {selectedMemberForCard.memberId}
                    </h3>
                    <button
                      onClick={() => setSelectedMemberForCard(null)}
                      className="text-xs font-semibold text-slate-400 hover:text-white"
                    >
                      Close
                    </button>
                  </div>
                  <MemberIdCard
                    member={selectedMemberForCard}
                    gymName={gymInfo?.name || "IRONPULSE FITNESS CLUB"}
                    logoUrl={gymInfo?.logoUrl}
                    logoIcon={gymInfo?.logoIcon}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: FEES & PAYMENTS */}
        {activeTab === "fees" && (
          <div className="space-y-8">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-white">
                  Manage Membership Plans &amp; Pricing
                </h2>
                {planMsg && (
                  <span className="rounded-lg bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                    {planMsg}
                  </span>
                )}
              </div>
              <div className="grid gap-4 md:grid-cols-3">
                {plans.map((p, idx) => (
                  <div
                    key={p.name}
                    className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold text-white">{p.name} Plan</h3>
                      <span className="text-xs text-orange-400">{p.badge || "Plan"}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block text-[11px] text-slate-400">
                          Price (₹)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={p.price}
                          onChange={(e) => {
                            const updated = [...plans];
                            updated[idx] = { ...p, price: Number(e.target.value) };
                            setPlans(updated);
                          }}
                          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm font-bold text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] text-slate-400">
                          Days
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={p.durationDays}
                          onChange={(e) => {
                            const updated = [...plans];
                            updated[idx] = {
                              ...p,
                              durationDays: Number(e.target.value),
                            };
                            setPlans(updated);
                          }}
                          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-slate-400">
                        Badge Label
                      </label>
                      <input
                        type="text"
                        value={p.badge || ""}
                        onChange={(e) => {
                          const updated = [...plans];
                          updated[idx] = { ...p, badge: e.target.value };
                          setPlans(updated);
                        }}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSavePlan(plans[idx])}
                      className="w-full rounded-xl bg-slate-800 py-2 text-xs font-bold text-orange-400 transition hover:bg-slate-700"
                    >
                      Save {p.name} Price
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-8 lg:grid-cols-12">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-4">
                <h3 className="mb-4 text-lg font-bold text-white">Record Payment</h3>
                <form onSubmit={handleRecordPayment} className="space-y-3">
                  <input
                    type="text"
                    required
                    value={paymentForm.memberId}
                    onChange={(e) =>
                      setPaymentForm({ ...paymentForm, memberId: e.target.value })
                    }
                    placeholder="Member ID (e.g. GYM004)"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                  />
                  <select
                    value={paymentForm.plan}
                    onChange={(e) =>
                      setPaymentForm({ ...paymentForm, plan: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                  >
                    {plans.map((p) => (
                      <option key={p.name} value={p.name}>
                        {p.name} (₹{Number(p.price).toLocaleString("en-IN")})
                      </option>
                    ))}
                  </select>
                  <select
                    value={paymentForm.method}
                    onChange={(e) =>
                      setPaymentForm({ ...paymentForm, method: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                  >
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash</option>
                    <option value="Card">Card</option>
                  </select>
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-orange-400"
                  >
                    Save &amp; Activate Plan
                  </button>
                </form>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-8">
                <h3 className="mb-4 text-lg font-bold text-white">Payment Records</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                      <tr>
                        <th className="py-2">Member</th>
                        <th className="py-2">Plan</th>
                        <th className="py-2">Amount</th>
                        <th className="py-2">Status</th>
                        <th className="py-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {payments.map((p) => (
                        <tr key={p._id}>
                          <td className="py-3">
                            <span className="font-mono text-xs text-orange-400">
                              {p.memberId}
                            </span>{" "}
                            <span className="text-white">{p.memberName}</span>
                          </td>
                          <td className="py-3 text-slate-300">{p.plan}</td>
                          <td className="py-3 text-white">
                            ₹{Number(p.amount).toLocaleString("en-IN")}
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
                          <td className="py-3 text-right">
                            {p.status !== "Paid" && (
                              <button
                                onClick={() => handleMarkPaid(p._id)}
                                className="rounded-lg bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/30"
                              >
                                Mark Paid
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: WORKOUTS & DIET */}
        {activeTab === "routines" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-4">
              <h3 className="mb-4 text-lg font-bold text-white">Add Workout Schedule</h3>
              <form onSubmit={handleAddWorkout} className="space-y-3">
                <input
                  type="text"
                  required
                  value={newWorkout.day}
                  onChange={(e) => setNewWorkout({ ...newWorkout, day: e.target.value })}
                  placeholder="Day (e.g. Sunday)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                />
                <input
                  type="text"
                  required
                  value={newWorkout.title}
                  onChange={(e) =>
                    setNewWorkout({ ...newWorkout, title: e.target.value })
                  }
                  placeholder="Workout Title"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                />
                <input
                  type="text"
                  value={newWorkout.exerciseName}
                  onChange={(e) =>
                    setNewWorkout({ ...newWorkout, exerciseName: e.target.value })
                  }
                  placeholder="Primary Exercise"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-orange-400"
                >
                  Add Workout Plan
                </button>
              </form>

              <h3 className="mb-3 mt-8 text-base font-bold text-white">
                Recent Member Workout Logs
              </h3>
              <div className="space-y-2">
                {workoutLogs.slice(0, 5).map((l) => (
                  <div
                    key={l._id}
                    className="rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs"
                  >
                    <p className="font-bold text-white">
                      {l.memberName} ({l.memberId})
                    </p>
                    <p className="text-orange-400">{l.workoutTitle}</p>
                    <p className="text-slate-400">{l.date}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-6 lg:col-span-8">
              <div className="grid gap-4 sm:grid-cols-2">
                {workouts.map((w) => (
                  <div
                    key={w._id}
                    className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4"
                  >
                    <span className="rounded bg-orange-500/20 px-2 py-0.5 text-xs font-bold text-orange-400">
                      {w.day}
                    </span>
                    <h4 className="mt-2 font-bold text-white">{w.title}</h4>
                    <p className="text-xs text-slate-400">{w.duration}</p>
                  </div>
                ))}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {diets.map((d) => (
                  <div
                    key={d._id}
                    className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4"
                  >
                    <h4 className="font-bold text-white">{d.goal}</h4>
                    <p className="text-xs text-emerald-400">{d.calories}</p>
                    <p className="mt-1 text-xs text-slate-400">{d.macros}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: GYM INFO */}
        {activeTab === "info" && gymInfo && (
          <form
            onSubmit={handleSaveGymInfo}
            className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-slate-800 bg-slate-900/70 p-6"
          >
            <h2 className="text-lg font-bold text-white">
              Edit Gym Branding, Icon/Logo &amp; Owner Details
            </h2>
            {infoSavedMsg && (
              <p className="rounded-xl bg-emerald-500/15 px-4 py-2.5 text-sm text-emerald-300">
                {infoSavedMsg}
              </p>
            )}

            {/* Branding: Name, Tagline, Icon / Logo */}
            <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-orange-400">
                Gym Name &amp; Icon / Logo
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Gym Name</label>
                  <input
                    type="text"
                    value={gymInfo.name || ""}
                    onChange={(e) => setGymInfo({ ...gymInfo, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Tagline</label>
                  <input
                    type="text"
                    value={gymInfo.tagline || ""}
                    onChange={(e) => setGymInfo({ ...gymInfo, tagline: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Choose Built-in Icon
                  </label>
                  <select
                    value={gymInfo.logoIcon || "Dumbbell"}
                    onChange={(e) => setGymInfo({ ...gymInfo, logoIcon: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                  >
                    <option value="Dumbbell">Dumbbell</option>
                    <option value="Flame">Flame</option>
                    <option value="Award">Award / Trophy</option>
                    <option value="ShieldCheck">Shield</option>
                    <option value="Zap">Lightning / Energy</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Upload Custom Logo Image (optional)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Or Logo Image URL (leave empty to use chosen icon)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={gymInfo.logoUrl || ""}
                    onChange={(e) => setGymInfo({ ...gymInfo, logoUrl: e.target.value })}
                    placeholder="https://... or uploaded image"
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                  />
                  {gymInfo.logoUrl && (
                    <button
                      type="button"
                      onClick={() => setGymInfo({ ...gymInfo, logoUrl: "" })}
                      className="rounded-xl border border-slate-700 px-3 py-2 text-xs text-rose-400 hover:bg-slate-800"
                    >
                      Clear Logo
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-400">Introduction</label>
              <textarea
                rows={2}
                value={gymInfo.intro || ""}
                onChange={(e) => setGymInfo({ ...gymInfo, intro: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Full Description
              </label>
              <textarea
                rows={3}
                value={gymInfo.description || ""}
                onChange={(e) =>
                  setGymInfo({ ...gymInfo, description: e.target.value })
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
              />
            </div>

            {/* Owner Details */}
            <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-orange-400">
                Owner Details
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Owner Name</label>
                  <input
                    type="text"
                    value={gymInfo.owner?.name || ""}
                    onChange={(e) =>
                      setGymInfo({
                        ...gymInfo,
                        owner: { ...gymInfo.owner, name: e.target.value },
                      })
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Owner Title
                  </label>
                  <input
                    type="text"
                    value={gymInfo.owner?.title || ""}
                    onChange={(e) =>
                      setGymInfo({
                        ...gymInfo,
                        owner: { ...gymInfo.owner, title: e.target.value },
                      })
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Owner Phone
                  </label>
                  <input
                    type="text"
                    value={gymInfo.owner?.phone || ""}
                    onChange={(e) =>
                      setGymInfo({
                        ...gymInfo,
                        owner: { ...gymInfo.owner, phone: e.target.value },
                      })
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Owner Email
                  </label>
                  <input
                    type="email"
                    value={gymInfo.owner?.email || ""}
                    onChange={(e) =>
                      setGymInfo({
                        ...gymInfo,
                        owner: { ...gymInfo.owner, email: e.target.value },
                      })
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Owner Experience
                </label>
                <input
                  type="text"
                  value={gymInfo.owner?.experience || ""}
                  onChange={(e) =>
                    setGymInfo({
                      ...gymInfo,
                      owner: { ...gymInfo.owner, experience: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Owner Bio</label>
                <textarea
                  rows={2}
                  value={gymInfo.owner?.bio || ""}
                  onChange={(e) =>
                    setGymInfo({
                      ...gymInfo,
                      owner: { ...gymInfo.owner, bio: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
            </div>

            {/* Contact & Hours */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-slate-400">Gym Address</label>
                <input
                  type="text"
                  value={gymInfo.contact?.address || ""}
                  onChange={(e) =>
                    setGymInfo({
                      ...gymInfo,
                      contact: { ...gymInfo.contact, address: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Contact Phone</label>
                <input
                  type="text"
                  value={gymInfo.contact?.phone || ""}
                  onChange={(e) =>
                    setGymInfo({
                      ...gymInfo,
                      contact: { ...gymInfo.contact, phone: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Contact Email</label>
                <input
                  type="email"
                  value={gymInfo.contact?.email || ""}
                  onChange={(e) =>
                    setGymInfo({
                      ...gymInfo,
                      contact: { ...gymInfo.contact, email: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Opening Hours</label>
                <input
                  type="text"
                  value={gymInfo.contact?.hours || ""}
                  onChange={(e) =>
                    setGymInfo({
                      ...gymInfo,
                      contact: { ...gymInfo.contact, hours: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              className="rounded-xl bg-orange-500 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-orange-400"
            >
              Save All Gym Settings
            </button>
          </form>
        )}

        {activeTab === "info" && (
          <form
            onSubmit={handleChangeAdminCreds}
            className="mx-auto mt-8 max-w-3xl space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-6"
          >
            <h2 className="text-lg font-bold text-white">
              Admin Login Email &amp; Password
            </h2>
            <p className="text-xs text-slate-400">
              Change your default admin login email or password for production security.
            </p>
            {credsMsg && (
              <p
                className={`rounded-xl px-4 py-2.5 text-sm ${
                  credsMsg.type === "success"
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-rose-500/15 text-rose-300"
                }`}
              >
                {credsMsg.text}
              </p>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-slate-400">Admin Name</label>
                <input
                  type="text"
                  value={adminCreds.newName}
                  onChange={(e) =>
                    setAdminCreds({ ...adminCreds, newName: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Admin Login Email
                </label>
                <input
                  type="email"
                  required
                  value={adminCreds.newEmail}
                  onChange={(e) =>
                    setAdminCreds({ ...adminCreds, newEmail: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Current Password (Required)
                </label>
                <input
                  type="password"
                  required
                  value={adminCreds.currentPassword}
                  onChange={(e) =>
                    setAdminCreds({ ...adminCreds, currentPassword: e.target.value })
                  }
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  New Password (min 6 chars, optional)
                </label>
                <input
                  type="password"
                  minLength={6}
                  value={adminCreds.newPassword}
                  onChange={(e) =>
                    setAdminCreds({ ...adminCreds, newPassword: e.target.value })
                  }
                  placeholder="Leave blank to keep current"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              className="rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
            >
              Update Admin Credentials
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
