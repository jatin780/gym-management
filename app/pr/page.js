"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { Trophy, PlusCircle, Trash2, ArrowLeft, Dumbbell } from "lucide-react";

const EXERCISE_PRESETS = [
  "Chest Press",
  "Leg Press",
  "Barbell Squat",
  "Deadlift",
  "Shoulder Press",
  "Lat Pulldown",
  "Bicep Curl",
];

export default function PrSectionPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [gymInfo, setGymInfo] = useState(null);
  const [prs, setPrs] = useState([]);
  const [form, setForm] = useState({
    exercise: "Chest Press",
    weight: "",
    unit: "kg",
    notes: "",
  });
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);

  async function loadPrs() {
    try {
      const [authRes, prRes, infoRes] = await Promise.all([
        fetch("/api/auth/me").then((r) => r.json()),
        fetch("/api/prs").then((r) => r.json()),
        fetch("/api/gym-info").then((r) => r.json()),
      ]);

      if (!authRes.user || authRes.user.role !== "member") {
        router.replace("/login");
        return;
      }

      setUser(authRes.user);
      if (prRes.prs) setPrs(prRes.prs);
      if (infoRes.gymInfo) setGymInfo(infoRes.gymInfo);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPrs();
  }, []);

  async function handleAddPr(e) {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/prs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(`Saved ${form.exercise} — ${form.weight} ${form.unit} PR!`);
      setForm((prev) => ({ ...prev, weight: "", notes: "" }));
      loadPrs();
    } else {
      setMsg(data.error || "Could not save PR.");
    }
  }

  async function handleDeletePr(id) {
    await fetch(`/api/prs?id=${id}`, { method: "DELETE" });
    loadPrs();
  }

  // Group best PR per exercise
  const bestByExercise = {};
  for (const p of prs) {
    const key = p.exercise.toLowerCase();
    const numVal = parseFloat(p.weight);
    if (
      !bestByExercise[key] ||
      (!Number.isNaN(numVal) && numVal > parseFloat(bestByExercise[key].weight))
    ) {
      bestByExercise[key] = p;
    }
  }
  const bestList = Object.values(bestByExercise);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center">
        Loading PR Section...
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
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/member"
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-orange-400 hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Member Portal
            </Link>
            <h1 className="flex items-center gap-2.5 text-2xl font-bold text-white sm:text-3xl">
              <Trophy className="h-7 w-7 text-orange-400" />
              PR Section (Personal Records)
            </h1>
            <p className="text-sm text-slate-400">
              Track your heaviest lifts and personal bests for{" "}
              <span className="font-mono font-semibold text-orange-400">
                {user?.memberId}
              </span>
            </p>
          </div>
        </div>

        {/* Best PR Cards */}
        {bestList.length > 0 && (
          <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {bestList.map((b) => (
              <div
                key={b._id}
                className="rounded-2xl border border-orange-500/30 bg-gradient-to-br from-orange-500/10 to-slate-900 p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-orange-400">
                    Best PR
                  </span>
                  <Dumbbell className="h-4 w-4 text-orange-400" />
                </div>
                <p className="mt-2 text-base font-bold text-white">{b.exercise}</p>
                <p className="mt-1 text-3xl font-extrabold text-emerald-400">
                  {b.weight} {b.unit}
                </p>
                <p className="mt-1 font-mono text-[11px] text-slate-400">{b.date}</p>
              </div>
            ))}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Add PR Form */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-5">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-white">
              <PlusCircle className="h-5 w-5 text-orange-400" />
              Add New PR
            </h2>
            {msg && (
              <p className="mb-3 rounded-xl bg-emerald-500/15 px-3 py-2 text-xs text-emerald-300">
                {msg}
              </p>
            )}

            <div className="mb-3 flex flex-wrap gap-1.5">
              {EXERCISE_PRESETS.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, exercise: ex }))}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    form.exercise === ex
                      ? "bg-orange-500 text-slate-950"
                      : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  {ex}
                </button>
              ))}
            </div>

            <form onSubmit={handleAddPr} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Exercise Name
                </label>
                <input
                  type="text"
                  required
                  value={form.exercise}
                  onChange={(e) => setForm({ ...form, exercise: e.target.value })}
                  placeholder="e.g. Chest Press, Leg Press"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="mb-1 block text-xs text-slate-400">
                    PR Weight / Value
                  </label>
                  <input
                    type="text"
                    required
                    value={form.weight}
                    onChange={(e) => setForm({ ...form, weight: e.target.value })}
                    placeholder="e.g. 90 or 200"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-400">Unit</label>
                  <select
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
                  >
                    <option value="kg">kg</option>
                    <option value="lbs">lbs</option>
                    <option value="reps">reps</option>
                    <option value="mins">mins</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">
                  Notes (optional)
                </label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="e.g. 1RM clean form, spotter assisted"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-orange-400"
              >
                Save Personal Record
              </button>
            </form>
          </div>

          {/* PR History Table */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-7">
            <h2 className="mb-4 text-lg font-bold text-white">
              My PR History ({prs.length})
            </h2>
            {prs.length === 0 ? (
              <p className="text-sm text-slate-400">
                No PRs recorded yet. Add your first lift (e.g., Chest Press 90 kg or Leg
                Press 200 kg)!
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                    <tr>
                      <th className="py-2">Exercise</th>
                      <th className="py-2">PR</th>
                      <th className="py-2">Date</th>
                      <th className="py-2">Notes</th>
                      <th className="py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {prs.map((p) => (
                      <tr key={p._id}>
                        <td className="py-3 font-semibold text-white">{p.exercise}</td>
                        <td className="py-3 font-bold text-emerald-400">
                          {p.weight} {p.unit}
                        </td>
                        <td className="py-3 font-mono text-xs text-slate-400">
                          {p.date}
                        </td>
                        <td className="py-3 text-xs text-slate-400">
                          {p.notes || "-"}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            onClick={() => handleDeletePr(p._id)}
                            title="Delete PR"
                            className="rounded-lg bg-slate-800 p-1.5 text-rose-400 hover:bg-rose-500/20"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
