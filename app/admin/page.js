"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import QrScanner from "@/components/QrScanner";
import MemberIdCard from "@/components/MemberIdCard";
import CameraPhotoCapture from "@/components/CameraPhotoCapture";
import PasswordInput from "@/components/PasswordInput";
import { compressImageToDataUrl } from "@/lib/image-utils";
import {
  getDaysUntilExpiry,
  buildWhatsAppLink,
  sendAppNotification,
} from "@/lib/expiry-utils";
import {
  QrCode,
  Users,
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
  AlertTriangle,
  MessageCircle,
  RefreshCw,
  X,
  Bell,
} from "lucide-react";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState("attendance");
  const [loading, setLoading] = useState(true);
  const [showAlertsPopup, setShowAlertsPopup] = useState(false);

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
    password: "",
    photoUrl: "",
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
      if (memData.members) {
        setMembers(memData.members);
        const alerts = memData.members.filter((m) => {
          const d = getDaysUntilExpiry(m.expiryDate);
          return m.membershipStatus === "expired" || (d !== null && d <= 5);
        });
        if (alerts.length > 0 && loading) {
          setShowAlertsPopup(true);
          sendAppNotification(
            "Gym Membership Expiry Alerts",
            `${alerts.length} member(s) are expiring within 5 days or already expired.`
          );
        }
      }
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

  async function uploadImageAsset(fileOrDataUrl, folder = "gym-members") {
    const compressed = await compressImageToDataUrl(fileOrDataUrl, 200, 0.72);
    const res = await fetch("/api/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageDataUrl: compressed, folder }),
    });
    const data = await res.json();
    if (res.ok && data.url) {
      return data.url;
    }
    return compressed;
  }

  async function handleMemberPhotoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadImageAsset(file, "gym-members");
      setNewMember((prev) => ({ ...prev, photoUrl: url }));
    } catch (err) {
      console.error(err);
    }
  }

  async function handleAddMember(e) {
    e.preventDefault();
    setMemberMsg("");
    const payload = {
      ...newMember,
      password: newMember.password.trim() || "member123",
    };
    const res = await fetch("/api/members", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      setMemberMsg(
        `Registered ${data.member.name}! Give them Member ID: ${data.member.memberId} & Password: ${payload.password}`
      );
      setNewMember({
        name: "",
        phone: "",
        email: "",
        plan: "Monthly",
        goal: "Muscle Gain",
        password: "",
        photoUrl: "",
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

  async function handleQuickRenew(member) {
    const daysMap = { Monthly: 30, Quarterly: 90, "4 Months": 120, Yearly: 365 };
    const days = daysMap[member.plan] || 30;
    const base = new Date();
    base.setDate(base.getDate() + days);
    const nextExpiry = base.toISOString().split("T")[0];

    await fetch(`/api/members/${member.memberId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        membershipStatus: "active",
        expiryDate: nextExpiry,
      }),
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

  async function handleLogoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadImageAsset(file, "gym-logos");
      setGymInfo((prev) => ({ ...prev, logoUrl: url }));
    } catch (err) {
      console.error(err);
    }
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

  const expiryAlerts = members
    .map((m) => ({
      ...m,
      daysLeft: getDaysUntilExpiry(m.expiryDate),
    }))
    .filter(
      (m) => m.membershipStatus === "expired" || (m.daysLeft !== null && m.daysLeft <= 5)
    )
    .sort((a, b) => (a.daysLeft ?? -999) - (b.daysLeft ?? -999));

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
        {/* Owner Expiry Alert Banner */}
        {expiryAlerts.length > 0 && (
          <div className="no-print mb-6 flex flex-col justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <Bell className="h-5 w-5 shrink-0 text-amber-400" />
              <div className="text-sm">
                <p className="font-bold text-amber-300">
                  {expiryAlerts.length} Membership Expiry Alert(s) (5 Days / Last Day /
                  Expired)
                </p>
                <p className="text-xs text-slate-300">
                  Send WhatsApp renewal reminders or renew memberships in 1 click.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowAlertsPopup(true)}
              className="shrink-0 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
            >
              View Alerts &amp; Send WhatsApp
            </button>
          </div>
        )}

        {/* Owner Expiry Alerts Popup Modal */}
        {showAlertsPopup && expiryAlerts.length > 0 && (
          <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-amber-500/40 bg-slate-900 p-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="h-5 w-5 text-amber-400" />
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      Membership Expiry Alerts ({expiryAlerts.length})
                    </h3>
                    <p className="text-xs text-slate-400">
                      Members expiring within 5 days, on their last day, or already expired
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowAlertsPopup(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {expiryAlerts.map((m) => {
                  const statusLabel =
                    m.daysLeft !== null && m.daysLeft < 0
                      ? `Expired (${Math.abs(m.daysLeft)}d ago)`
                      : m.daysLeft === 0
                      ? "LAST DAY (Expires Today!)"
                      : `Expires in ${m.daysLeft} day(s)`;

                  const waLink = buildWhatsAppLink(
                    m.phone,
                    `Hi ${m.name} (${m.memberId}), your ${m.plan} gym membership at ${
                      gymInfo?.name || "our gym"
                    } ${
                      m.daysLeft !== null && m.daysLeft < 0
                        ? `expired on ${m.expiryDate}`
                        : `is expiring on ${m.expiryDate}`
                    }. Please renew your membership!`
                  );

                  return (
                    <div
                      key={m.memberId}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950 p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-bold text-white">
                          {m.name}{" "}
                          <span className="font-mono text-xs text-orange-400">
                            ({m.memberId})
                          </span>
                        </p>
                        <p className="text-xs text-slate-400">
                          {m.plan} • {m.phone} • Expiry: {m.expiryDate}
                        </p>
                        <span
                          className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            m.daysLeft !== null && m.daysLeft <= 0
                              ? "bg-rose-500/20 text-rose-300"
                              : "bg-amber-500/20 text-amber-300"
                          }`}
                        >
                          {statusLabel}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {waLink && (
                          <a
                            href={waLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            WhatsApp
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleQuickRenew(m)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-orange-400"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Renew
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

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
              { id: "routines", label: "Workouts & Diet", icon: Dumbbell },
              { id: "info", label: "Gym Info & Security", icon: Settings },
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
                  <option value="Monthly">Monthly (30 Days)</option>
                  <option value="Quarterly">Quarterly (90 Days)</option>
                  <option value="4 Months">4 Months (120 Days)</option>
                  <option value="Yearly">Yearly (365 Days)</option>
                </select>
                <input
                  type="text"
                  value={newMember.password}
                  onChange={(e) =>
                    setNewMember({ ...newMember, password: e.target.value })
                  }
                  placeholder="Login Password (default: member123)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                />
                <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950 p-3">
                  <label className="block text-xs font-semibold text-slate-300">
                    Member Photo (Locked after registration)
                  </label>
                  <CameraPhotoCapture
                    onCapture={async (dataUrl) => {
                      const url = await uploadImageAsset(dataUrl, "gym-members");
                      setNewMember((prev) => ({ ...prev, photoUrl: url }));
                    }}
                  />
                  <div className="text-[11px] text-slate-400">Or upload from device:</div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleMemberPhotoUpload}
                    className="w-full text-xs text-slate-300"
                  />
                  {newMember.photoUrl && (
                    <img
                      src={newMember.photoUrl}
                      alt="Preview"
                      className="mt-2 h-20 w-20 rounded-xl border border-orange-500/40 object-cover"
                    />
                  )}
                </div>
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
                            <div className="flex items-center gap-2.5">
                              {m.photoUrl ? (
                                <img
                                  src={m.photoUrl}
                                  alt={m.name}
                                  className="h-8 w-8 rounded-lg object-cover border border-slate-700"
                                />
                              ) : (
                                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 text-xs font-bold text-orange-400">
                                  {(m.name || "M").charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div>
                                <p className="font-semibold text-white">{m.name}</p>
                                <p className="text-xs text-slate-400">{m.phone}</p>
                              </div>
                            </div>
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
                              {(() => {
                                const dLeft = getDaysUntilExpiry(m.expiryDate);
                                if (
                                  m.membershipStatus === "expired" ||
                                  (dLeft !== null && dLeft <= 5)
                                ) {
                                  const wa = buildWhatsAppLink(
                                    m.phone,
                                    `Hi ${m.name} (${m.memberId}), your ${m.plan} gym membership ${
                                      dLeft !== null && dLeft < 0
                                        ? `expired on ${m.expiryDate}`
                                        : `is expiring on ${m.expiryDate}`
                                    }. Please renew!`
                                  );
                                  return (
                                    <>
                                      {wa && (
                                        <a
                                          href={wa}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          title="Send WhatsApp Expiry Reminder"
                                          className="rounded-lg bg-emerald-500/20 p-1.5 text-emerald-400 hover:bg-emerald-500/30"
                                        >
                                          <MessageCircle className="h-4 w-4" />
                                        </a>
                                      )}
                                      <button
                                        onClick={() => handleQuickRenew(m)}
                                        title="Quick Renew Membership"
                                        className="rounded-lg bg-orange-500/20 p-1.5 text-orange-400 hover:bg-orange-500/30"
                                      >
                                        <RefreshCw className="h-4 w-4" />
                                      </button>
                                    </>
                                  );
                                }
                                return null;
                              })()}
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
                <PasswordInput
                  required
                  value={adminCreds.currentPassword}
                  onChange={(e) =>
                    setAdminCreds({ ...adminCreds, currentPassword: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  New Password (min 6 chars, optional)
                </label>
                <PasswordInput
                  minLength={6}
                  placeholder="Leave blank to keep current"
                  value={adminCreds.newPassword}
                  onChange={(e) =>
                    setAdminCreds({ ...adminCreds, newPassword: e.target.value })
                  }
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
