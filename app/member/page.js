"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import MemberIdCard from "@/components/MemberIdCard";
import QrScanner from "@/components/QrScanner";
import PasswordInput from "@/components/PasswordInput";
import {
  getDaysUntilExpiry,
  buildWhatsAppLink,
  sendAppNotification,
} from "@/lib/expiry-utils";
import {
  QrCode,
  CalendarCheck,
  Dumbbell,
  Utensils,
  BarChart3,
  UserCog,
  Trophy,
  CheckCircle2,
  AlertTriangle,
  PlusCircle,
  MessageCircle,
  X,
} from "lucide-react";

const ALL_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const JOIN_REASONS = [
  "Lose Weight & Remove Fat",
  "Lean Body & Toning",
  "Gain Weight & Muscle",
  "Increase PR & Strength",
  "General Fitness & Stamina",
];

export default function MemberPortalPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [member, setMember] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [checkedInToday, setCheckedInToday] = useState(false);
  const [workouts, setWorkouts] = useState([]);
  const [diets, setDiets] = useState([]);
  const [workoutLogs, setWorkoutLogs] = useState([]);
  const [gymInfo, setGymInfo] = useState(null);
  const [activeTab, setActiveTab] = useState("pass");
  const [scanResult, setScanResult] = useState(null);
  const [manualCode, setManualCode] = useState("");
  const [logForm, setLogForm] = useState({
    workoutTitle: "",
    duration: "45 mins",
    exercisesCount: "5",
    notes: "",
  });

  // Profile & custom plan state
  const [profileForm, setProfileForm] = useState({
    age: "",
    weight: "",
    goal: "Muscle Gain",
    joinReasons: [],
    customWorkoutDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    customDiet: {
      goal: "My Custom Diet Plan",
      calories: "2,200 kcal",
      mealsText: "",
    },
  });
  const [profileMsg, setProfileMsg] = useState("");

  // Change password state
  const [passForm, setPassForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passMsg, setPassMsg] = useState(null);
  const [showExpiryPopup, setShowExpiryPopup] = useState(false);

  const [loading, setLoading] = useState(true);

  async function loadPortalData() {
    try {
      const authRes = await fetch("/api/auth/me");
      const authData = await authRes.json();
      if (!authData.user || authData.user.role !== "member") {
        router.replace("/login");
        return;
      }
      setUser(authData.user);
      setMember(authData.member);

      if (authData.member) {
        const m = authData.member;
        setProfileForm({
          age: m.age ?? "",
          weight: m.weight ?? "",
          goal: m.goal || "Muscle Gain",
          joinReasons: Array.isArray(m.joinReasons) ? m.joinReasons : [],
          customWorkoutDays:
            Array.isArray(m.customWorkoutDays) && m.customWorkoutDays.length > 0
              ? m.customWorkoutDays
              : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
          customDiet: m.customDiet || {
            goal: "My Custom Diet Plan",
            calories: "2,200 kcal",
            mealsText:
              "Breakfast: Oats & Eggs\nLunch: Chicken/Paneer, Rice & Salad\nPre-Workout: Banana & Black Coffee\nDinner: High Protein & Veggies",
          },
        });
      }

      const [attRes, routRes, logRes, infoRes] = await Promise.all([
        fetch("/api/attendance").then((r) => r.json()),
        fetch("/api/routines").then((r) => r.json()),
        fetch("/api/workout-logs").then((r) => r.json()),
        fetch("/api/gym-info").then((r) => r.json()),
      ]);

      if (attRes.records) setAttendance(attRes.records);
      setCheckedInToday(Boolean(attRes.checkedInToday));
      if (routRes.workouts) setWorkouts(routRes.workouts);
      if (routRes.diets) setDiets(routRes.diets);
      if (logRes.logs) setWorkoutLogs(logRes.logs);
      if (infoRes.gymInfo) setGymInfo(infoRes.gymInfo);

      if (authData.member) {
        const dLeft = getDaysUntilExpiry(authData.member.expiryDate);
        if (
          authData.member.membershipStatus === "expired" ||
          (dLeft !== null && dLeft <= 5)
        ) {
          setShowExpiryPopup(true);
          const msg =
            dLeft !== null && dLeft < 0
              ? `Your ${authData.member.plan} membership expired on ${authData.member.expiryDate}. Please renew!`
              : dLeft === 0
              ? `Last day! Your ${authData.member.plan} membership expires TODAY.`
              : `Your ${authData.member.plan} membership expires in ${dLeft} day(s) (${authData.member.expiryDate}).`;
          sendAppNotification("Gym Membership Renewal Reminder", msg);
        }
      }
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
      setLogForm({
        workoutTitle: "",
        duration: "45 mins",
        exercisesCount: "5",
        notes: "",
      });
      loadPortalData();
    }
  }

  async function handleSaveProfile(overrides = {}) {
    setProfileMsg("");
    const payload = { ...profileForm, ...overrides };
    const res = await fetch("/api/member/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      setMember(data.member);
      setProfileMsg(data.message || "Saved!");
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setPassMsg(null);
    if (passForm.newPassword !== passForm.confirmPassword) {
      setPassMsg({ type: "error", text: "New passwords do not match." });
      return;
    }
    const res = await fetch("/api/auth/change-member-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        currentPassword: passForm.currentPassword,
        newPassword: passForm.newPassword,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setPassMsg({ type: "success", text: data.message });
      setPassForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } else {
      setPassMsg({ type: "error", text: data.error || "Failed to update password." });
    }
  }

  // Daily & Weekly report calculations
  const todayStr = new Date().toISOString().split("T")[0];
  const weekAgoDate = new Date();
  weekAgoDate.setDate(weekAgoDate.getDate() - 6);
  const weekAgoStr = weekAgoDate.toISOString().split("T")[0];

  const todayRecord = attendance.find((a) => a.date === todayStr);
  const weeklyAttendance = attendance.filter((a) => a.date >= weekAgoStr);
  const todayLogs = workoutLogs.filter((l) => l.date === todayStr);
  const weeklyLogs = workoutLogs.filter((l) => l.date >= weekAgoStr);
  const todayExercises = todayLogs.reduce(
    (sum, l) => sum + (Number(l.exercisesCount) || 1),
    0
  );
  const weeklyExercises = weeklyLogs.reduce(
    (sum, l) => sum + (Number(l.exercisesCount) || 1),
    0
  );

  const daysLeft = getDaysUntilExpiry(member?.expiryDate);
  const isExpiredOrExpiring =
    member?.membershipStatus === "expired" ||
    (daysLeft !== null && daysLeft <= 5);
  const ownerPhone = gymInfo?.owner?.phone || gymInfo?.contact?.phone || "";
  const memberRenewWaLink = buildWhatsAppLink(
    ownerPhone,
    `Hi ${gymInfo?.owner?.name || "Admin"}, I am ${member?.name} (Member ID: ${
      member?.memberId
    }). My ${member?.plan} membership ${
      daysLeft !== null && daysLeft < 0
        ? `expired on ${member?.expiryDate}`
        : `is expiring on ${member?.expiryDate}`
    }. Please renew my gym membership.`
  );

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
        {/* Persistent Expiry Banner */}
        {isExpiredOrExpiring && (
          <div className="no-print mb-6 flex flex-col justify-between gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
              <div className="text-sm">
                <p className="font-bold text-rose-300">
                  {daysLeft !== null && daysLeft < 0
                    ? `Membership Expired (${member?.expiryDate})`
                    : daysLeft === 0
                    ? "Last Day! Your Gym Membership Expires Today"
                    : `Membership Expiring Soon — ${daysLeft} Day(s) Left (${member?.expiryDate})`}
                </p>
                <p className="text-xs text-slate-300">
                  Please renew your membership at the gym reception to avoid entry
                  interruption.
                </p>
              </div>
            </div>
            {memberRenewWaLink && (
              <a
                href={memberRenewWaLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
              >
                <MessageCircle className="h-4 w-4" />
                Request Renewal on WhatsApp
              </a>
            )}
          </div>
        )}

        {/* Member Expiry App Popup Modal */}
        {showExpiryPopup && isExpiredOrExpiring && (
          <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-rose-500/40 bg-slate-900 p-6 shadow-2xl">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/20 text-rose-400">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      {daysLeft !== null && daysLeft < 0
                        ? "Membership Expired"
                        : "Membership Expiring Soon"}
                    </h3>
                    <p className="text-xs text-rose-300">
                      Member ID: {member?.memberId}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowExpiryPopup(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-300">
                {daysLeft !== null && daysLeft < 0
                  ? `Your ${member?.plan} gym membership expired on ${member?.expiryDate}. Please renew your membership to continue scanning your QR pass.`
                  : daysLeft === 0
                  ? `Today is the LAST DAY of your ${member?.plan} membership (${member?.expiryDate}). Please renew today!`
                  : `Your ${member?.plan} gym membership will expire in ${daysLeft} day(s) on ${member?.expiryDate}. Please renew soon!`}
              </p>

              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                {memberRenewWaLink && (
                  <a
                    href={memberRenewWaLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
                  >
                    <MessageCircle className="h-4 w-4" />
                    WhatsApp Owner
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setShowExpiryPopup(false)}
                  className="flex-1 rounded-xl border border-slate-700 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800"
                >
                  OK, Got It
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="no-print mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            {member?.photoUrl ? (
              <img
                src={member.photoUrl}
                alt={member.name}
                className="h-14 w-14 rounded-2xl border-2 border-orange-500/50 object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-700 bg-slate-800 text-xl font-bold text-orange-400">
                {(member?.name || "M").charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="text-2xl font-bold text-white sm:text-3xl">
                Welcome, {member?.name}
              </h1>
              <p className="text-sm text-slate-400">
                Member ID:{" "}
                <span className="font-mono font-semibold text-orange-400">
                  {member?.memberId}
                </span>
                {member?.weight ? ` • ${member.weight} kg` : ""}
                {member?.age ? ` • ${member.age} yrs` : ""}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/pr"
              className="inline-flex items-center gap-2 rounded-full border border-orange-500/40 bg-orange-500/15 px-4 py-2 text-xs font-bold text-orange-300 hover:bg-orange-500/25"
            >
              <Trophy className="h-4 w-4" />
              Open PR Section
            </Link>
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
            { id: "reports", label: "Daily & Weekly Report", icon: BarChart3 },
            { id: "workouts", label: "Workouts & Days", icon: Dumbbell },
            { id: "diet", label: "My Diet Plan", icon: Utensils },
            { id: "profile", label: "Profile & Password", icon: UserCog },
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
                  Arrived at the gym? Scan the Gym Entrance QR displayed at reception to
                  mark your attendance PRESENT automatically.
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

        {/* TAB 2: DAILY & WEEKLY REPORT */}
        {activeTab === "reports" && (
          <div className="space-y-8">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
                <h2 className="text-lg font-bold text-white">
                  Daily Report (Today — {todayStr})
                </h2>
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                    <p className="text-xs text-slate-400">Gym Attendance</p>
                    <p className="mt-1 text-xl font-extrabold text-emerald-400">
                      {todayRecord ? "Present" : "Not Yet"}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {todayRecord ? `Check-in: ${todayRecord.checkInTime}` : "Scan QR at entry"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                    <p className="text-xs text-slate-400">Exercises Done Today</p>
                    <p className="mt-1 text-3xl font-extrabold text-orange-400">
                      {todayExercises}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {todayLogs.length} workout session(s)
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
                <h2 className="text-lg font-bold text-white">
                  Weekly Report (Last 7 Days)
                </h2>
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                    <p className="text-xs text-slate-400">Days Visited Gym</p>
                    <p className="mt-1 text-3xl font-extrabold text-emerald-400">
                      {weeklyAttendance.length} / 7
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Target: {profileForm.customWorkoutDays.length} days/week
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                    <p className="text-xs text-slate-400">Exercises Done This Week</p>
                    <p className="mt-1 text-3xl font-extrabold text-orange-400">
                      {weeklyExercises}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Across {weeklyLogs.length} logged workouts
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
              <h3 className="mb-3 text-base font-bold text-white">
                This Week&apos;s Logged Workouts &amp; Exercises
              </h3>
              {weeklyLogs.length === 0 ? (
                <p className="text-sm text-slate-400">
                  No workouts logged this week yet. Go to the Workouts &amp; Days tab to log
                  your exercises!
                </p>
              ) : (
                <div className="space-y-2.5">
                  {weeklyLogs.map((l) => (
                    <div
                      key={l._id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-white">{l.workoutTitle}</p>
                        {l.notes && <p className="text-xs text-slate-400">{l.notes}</p>}
                      </div>
                      <div className="text-right text-xs">
                        <span className="rounded-full bg-orange-500/20 px-2.5 py-0.5 font-bold text-orange-300">
                          {l.exercisesCount || 1} exercises
                        </span>
                        <p className="mt-1 font-mono text-slate-400">{l.date}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: Workouts, Workout Days & Logs */}
        {activeTab === "workouts" && (
          <div className="space-y-8">
            {/* Customize Workout Days */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-white">
                    My Workout Days ({profileForm.customWorkoutDays.length} days/week)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Select which days of the week you train.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSaveProfile()}
                  className="rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-orange-400"
                >
                  Save Workout Days
                </button>
              </div>
              {profileMsg && (
                <p className="mt-2 text-xs text-emerald-400">{profileMsg}</p>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                {ALL_DAYS.map((day) => {
                  const selected = profileForm.customWorkoutDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => {
                        const next = selected
                          ? profileForm.customWorkoutDays.filter((d) => d !== day)
                          : [...profileForm.customWorkoutDays, day];
                        setProfileForm((prev) => ({ ...prev, customWorkoutDays: next }));
                      }}
                      className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                        selected
                          ? "bg-emerald-500 text-slate-950"
                          : "border border-slate-700 bg-slate-950 text-slate-400 hover:text-white"
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <h2 className="text-lg font-bold text-white">
                  Your Active Workout Schedule
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {workouts
                    .filter((w) => profileForm.customWorkoutDays.includes(w.day))
                    .map((w) => (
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
                            <li
                              key={i}
                              className="flex justify-between border-b border-slate-800/60 pb-1"
                            >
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
                      placeholder="e.g. Push Day — Chest & Triceps"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={logForm.duration}
                        onChange={(e) =>
                          setLogForm({ ...logForm, duration: e.target.value })
                        }
                        placeholder="Duration (45 mins)"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                      />
                      <input
                        type="number"
                        min={1}
                        value={logForm.exercisesCount}
                        onChange={(e) =>
                          setLogForm({ ...logForm, exercisesCount: e.target.value })
                        }
                        placeholder="Exercises count"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-orange-500 focus:outline-none"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={logForm.notes}
                      onChange={(e) => setLogForm({ ...logForm, notes: e.target.value })}
                      placeholder="Exercises done, weights, energy level..."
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
                  <h3 className="mb-3 text-base font-bold text-white">
                    My Workout Records
                  </h3>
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
                            <span className="font-mono text-xs text-slate-400">
                              {l.date}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-orange-400">
                            {l.duration} • {l.exercisesCount || 1} exercises
                          </p>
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
          </div>
        )}

        {/* TAB 4: My Diet Plan (Customizable) */}
        {activeTab === "diet" && (
          <div className="space-y-8">
            <div className="rounded-2xl border border-orange-500/30 bg-slate-900/70 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-white">
                    Customize My Diet Plan
                  </h2>
                  <p className="text-xs text-slate-400">
                    Edit your daily meals and calorie target below, or copy a gym preset.
                  </p>
                </div>
                {profileMsg && (
                  <span className="text-xs font-semibold text-emerald-400">
                    {profileMsg}
                  </span>
                )}
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Diet Goal</label>
                  <input
                    type="text"
                    value={profileForm.customDiet?.goal || ""}
                    onChange={(e) =>
                      setProfileForm((prev) => ({
                        ...prev,
                        customDiet: { ...prev.customDiet, goal: e.target.value },
                      }))
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Daily Calories Target
                  </label>
                  <input
                    type="text"
                    value={profileForm.customDiet?.calories || ""}
                    onChange={(e) =>
                      setProfileForm((prev) => ({
                        ...prev,
                        customDiet: { ...prev.customDiet, calories: e.target.value },
                      }))
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <div className="mt-3">
                <label className="mb-1 block text-xs text-slate-400">
                  My Daily Meals (Breakfast, Lunch, Pre/Post-Workout, Dinner)
                </label>
                <textarea
                  rows={5}
                  value={profileForm.customDiet?.mealsText || ""}
                  onChange={(e) =>
                    setProfileForm((prev) => ({
                      ...prev,
                      customDiet: { ...prev.customDiet, mealsText: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <button
                type="button"
                onClick={() => handleSaveProfile()}
                className="mt-4 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-orange-400"
              >
                Save My Diet Plan
              </button>
            </div>

            <div>
              <h3 className="mb-4 text-base font-bold text-white">
                Gym Coach Reference Diet Plans (Click to Copy)
              </h3>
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
                    <p className="mt-1 text-xs font-medium text-orange-400">
                      {d.macros}
                    </p>
                    <div className="mt-4 space-y-2">
                      {(d.meals || []).map((meal, i) => (
                        <div
                          key={i}
                          className="rounded-xl border border-slate-800 bg-slate-950 p-3"
                        >
                          <p className="text-xs font-bold uppercase text-slate-400">
                            {meal.time}
                          </p>
                          <p className="mt-1 text-sm text-slate-200">{meal.items}</p>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const text = (d.meals || [])
                          .map((m) => `${m.time}: ${m.items}`)
                          .join("\n");
                        setProfileForm((prev) => ({
                          ...prev,
                          customDiet: {
                            goal: d.goal,
                            calories: d.calories,
                            mealsText: text,
                          },
                        }));
                      }}
                      className="mt-4 w-full rounded-xl border border-slate-700 py-2 text-xs font-semibold text-orange-300 hover:bg-slate-800"
                    >
                      Use This as My Diet Plan
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: Profile & Change Password */}
        {activeTab === "profile" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-7">
              <h2 className="text-lg font-bold text-white">
                My Fitness Profile (Optional Details)
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Update your age, weight, and why you joined the gym. (Profile photo is
                locked by Admin.)
              </p>
              {profileMsg && (
                <p className="mt-3 rounded-xl bg-emerald-500/15 px-3 py-2 text-xs text-emerald-300">
                  {profileMsg}
                </p>
              )}

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Age (optional)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={100}
                    value={profileForm.age}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, age: e.target.value })
                    }
                    placeholder="e.g. 24"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Current Weight in kg (optional)
                  </label>
                  <input
                    type="number"
                    min={20}
                    max={300}
                    value={profileForm.weight}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, weight: e.target.value })
                    }
                    placeholder="e.g. 72"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="mb-2 block text-xs text-slate-400">
                  Why did you join the gym? (Select all that apply — optional)
                </label>
                <div className="flex flex-wrap gap-2">
                  {JOIN_REASONS.map((reason) => {
                    const active = profileForm.joinReasons.includes(reason);
                    return (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => {
                          const next = active
                            ? profileForm.joinReasons.filter((r) => r !== reason)
                            : [...profileForm.joinReasons, reason];
                          setProfileForm({ ...profileForm, joinReasons: next });
                        }}
                        className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                          active
                            ? "bg-orange-500 text-slate-950"
                            : "border border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500"
                        }`}
                      >
                        {reason}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleSaveProfile()}
                className="mt-6 rounded-xl bg-orange-500 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-orange-400"
              >
                Save Profile
              </button>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-5">
              <h2 className="text-lg font-bold text-white">Change My Password</h2>
              <p className="mt-1 text-xs text-slate-400">
                Use the eye icon to see what you type and avoid mistakes.
              </p>
              {passMsg && (
                <p
                  className={`mt-3 rounded-xl px-3 py-2 text-xs ${
                    passMsg.type === "success"
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-rose-500/15 text-rose-300"
                  }`}
                >
                  {passMsg.text}
                </p>
              )}
              <form onSubmit={handleChangePassword} className="mt-4 space-y-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Current Password
                  </label>
                  <PasswordInput
                    required
                    value={passForm.currentPassword}
                    onChange={(e) =>
                      setPassForm({ ...passForm, currentPassword: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    New Password (min 6 chars)
                  </label>
                  <PasswordInput
                    required
                    minLength={6}
                    value={passForm.newPassword}
                    onChange={(e) =>
                      setPassForm({ ...passForm, newPassword: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">
                    Confirm New Password
                  </label>
                  <PasswordInput
                    required
                    minLength={6}
                    value={passForm.confirmPassword}
                    onChange={(e) =>
                      setPassForm({ ...passForm, confirmPassword: e.target.value })
                    }
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
                >
                  Update Password
                </button>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
