"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import {
  Dumbbell,
  MapPin,
  Phone,
  Mail,
  Clock,
  CheckCircle2,
  QrCode,
  ShieldCheck,
  Flame,
  Calendar,
  Award,
  ArrowRight,
  PlayCircle,
} from "lucide-react";

const FALLBACK_INFO = {
  name: "IronPulse Fitness Club",
  tagline: "Forge Strength. Elevate Discipline. Transform Daily.",
  intro:
    "IronPulse Fitness Club is a modern strength, conditioning, and functional training facility designed for beginners and seasoned athletes alike.",
  description:
    "Equipped with competition-grade Olympic lifting platforms, turf conditioning lanes, biomechanically engineered machines, and personalized nutrition & workout coaching, IronPulse helps you build lasting fitness habits with real accountability.",
  owner: {
    name: "Vikram Mehta",
    title: "Founder & Head Strength Coach",
    experience: "12+ Years in Strength & Athletic Conditioning",
    bio: "Certified Strength & Conditioning Specialist (CSCS) and competitive powerlifter dedicated to science-backed training and sustainable nutrition.",
    phone: "+91 98765 43210",
    email: "vikram@ironpulse.fit",
  },
  contact: {
    address: "42 MG Road, Indiranagar, Bengaluru, Karnataka 560038",
    phone: "+91 98765 00000",
    email: "hello@ironpulse.fit",
    hours: "Mon - Sat: 5:30 AM - 10:30 PM | Sun: 7:00 AM - 2:00 PM",
  },
  gallery: [
    {
      title: "Olympic Lifting Zone",
      url: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=900&q=80",
      caption: "Calibrated plates, competition racks, and shock-absorbent platforms.",
    },
    {
      title: "Cardio & Conditioning Turf",
      url: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=900&q=80",
      caption: "Assault bikes, Concept2 rowers, and 25m sled turf.",
    },
    {
      title: "Personal Training Studio",
      url: "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=900&q=80",
      caption: "1-on-1 coaching, mobility assessment, and form correction.",
    },
    {
      title: "Strength & Hypertrophy Floor",
      url: "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=900&q=80",
      caption: "Custom dumbbells up to 60 kg and plate-loaded machines.",
    },
  ],
  videoUrl: "https://www.youtube.com/embed/gey73xiS8F4",
};

export default function HomePage() {
  const [gymInfo, setGymInfo] = useState(FALLBACK_INFO);
  const [plans, setPlans] = useState([]);
  const [workouts, setWorkouts] = useState([]);
  const [user, setUser] = useState(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/gym-info").then((r) => r.json()),
      fetch("/api/plans").then((r) => r.json()),
      fetch("/api/routines").then((r) => r.json()),
      fetch("/api/auth/me").then((r) => r.json()),
    ])
      .then(([infoData, plansData, routinesData, authData]) => {
        if (infoData?.gymInfo) setGymInfo(infoData.gymInfo);
        if (plansData?.plans) setPlans(plansData.plans);
        if (routinesData?.workouts) setWorkouts(routinesData.workouts.slice(0, 3));
        if (authData?.user) setUser(authData.user);
      })
      .catch(console.error);
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar
        user={user}
        gymName={gymInfo.name}
        logoUrl={gymInfo.logoUrl}
        logoIcon={gymInfo.logoIcon}
      />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/80">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(249,115,22,0.18),transparent_45%),radial-gradient(circle_at_bottom_left,rgba(16,185,129,0.12),transparent_45%)]" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:items-center lg:py-28">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-orange-400">
              <QrCode className="h-3.5 w-3.5" />
              Smart QR Attendance &amp; Member Portal
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              {gymInfo.name}
            </h1>
            <p className="text-lg font-medium text-orange-400">{gymInfo.tagline}</p>
            <p className="max-w-xl text-base leading-relaxed text-slate-300">
              {gymInfo.intro}
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-orange-500/20 transition hover:bg-orange-400"
              >
                Become a Member
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-6 py-3.5 text-sm font-bold text-white transition hover:border-slate-500 hover:bg-slate-800"
              >
                Admin / Member Login
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-4 border-t border-slate-800 pt-6">
              <div>
                <p className="text-2xl font-extrabold text-white">12,000+</p>
                <p className="text-xs text-slate-400">Sq. Ft Training Floor</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-orange-400">QR Pass</p>
                <p className="text-xs text-slate-400">Instant Entry Check-In</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-emerald-400">6-Day</p>
                <p className="text-xs text-slate-400">Workout &amp; Diet Plans</p>
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
              <img
                src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1200&q=80"
                alt="IronPulse Fitness Club Training Floor"
                className="h-[380px] w-full object-cover opacity-90"
              />
              <div className="grid grid-cols-2 gap-4 border-t border-slate-800 bg-slate-900/95 p-5">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-8 w-8 text-emerald-400" />
                  <div>
                    <p className="text-sm font-bold text-white">Certified Coaches</p>
                    <p className="text-xs text-slate-400">Guided form &amp; safety</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Flame className="h-8 w-8 text-orange-400" />
                  <div>
                    <p className="text-sm font-bold text-white">Custom Nutrition</p>
                    <p className="text-xs text-slate-400">Goal-based meal plans</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About & Owner Section */}
      <section id="about" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="space-y-5 lg:col-span-7">
            <span className="text-xs font-bold uppercase tracking-widest text-orange-400">
              About Our Gym
            </span>
            <h2 className="text-3xl font-bold text-white sm:text-4xl">
              Built for Serious Progress &amp; Everyday Consistency
            </h2>
            <p className="leading-relaxed text-slate-300">{gymInfo.description}</p>
            <div className="grid gap-4 pt-2 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <Calendar className="mb-2 h-5 w-5 text-orange-400" />
                <h3 className="font-semibold text-white">Dual QR Attendance</h3>
                <p className="mt-1 text-xs text-slate-400">
                  Scan your digital member card at reception or self-check-in using the entrance QR.
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <Dumbbell className="mb-2 h-5 w-5 text-emerald-400" />
                <h3 className="font-semibold text-white">Structured Routines</h3>
                <p className="mt-1 text-xs text-slate-400">
                  Access daily exercise splits, sets &amp; reps, and balanced diet plans in your portal.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-900/50 p-6 shadow-xl">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-500/20 text-orange-400 border border-orange-500/30">
                  <Award className="h-8 w-8" />
                </div>
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-orange-400">
                    Gym Owner &amp; Head Coach
                  </span>
                  <h3 className="text-xl font-bold text-white">
                    {gymInfo.owner?.name}
                  </h3>
                  <p className="text-xs text-slate-400">{gymInfo.owner?.title}</p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-300">
                {gymInfo.owner?.bio}
              </p>
              <div className="mt-5 space-y-2 border-t border-slate-800 pt-4 text-xs text-slate-400">
                <p>
                  <strong className="text-slate-200">Experience:</strong>{" "}
                  {gymInfo.owner?.experience}
                </p>
                <p>
                  <strong className="text-slate-200">Direct Phone:</strong>{" "}
                  {gymInfo.owner?.phone}
                </p>
                <p>
                  <strong className="text-slate-200">Email:</strong>{" "}
                  {gymInfo.owner?.email}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Photos & Video Tour */}
      <section id="gallery" className="border-y border-slate-800/80 bg-slate-900/30 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-orange-400">
                Facilities &amp; Media
              </span>
              <h2 className="mt-1 text-3xl font-bold text-white">
                Explore Our Training Zones
              </h2>
            </div>
            <p className="max-w-md text-sm text-slate-400">
              High-grade equipment, dedicated lifting platforms, and guided coaching spaces.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {(gymInfo.gallery || FALLBACK_INFO.gallery).map((item, idx) => (
              <div
                key={idx}
                className="group overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 transition hover:border-orange-500/40"
              >
                <div className="h-48 overflow-hidden">
                  <img
                    src={item.url}
                    alt={item.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-white">{item.title}</h3>
                  <p className="mt-1 text-xs text-slate-400">{item.caption}</p>
                </div>
              </div>
            ))}
          </div>

          {gymInfo.videoUrl && (
            <div className="mt-12 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-6">
              <div className="mb-4 flex items-center gap-2">
                <PlayCircle className="h-5 w-5 text-orange-400" />
                <h3 className="text-lg font-bold text-white">
                  Facility &amp; Training Highlights Video
                </h3>
              </div>
              <div className="aspect-video w-full overflow-hidden rounded-xl bg-slate-950">
                <iframe
                  src={gymInfo.videoUrl}
                  title="Gym Facility Tour"
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Fee Structure */}
      <section id="plans" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-12 text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-orange-400">
            Membership Fee Structure
          </span>
          <h2 className="mt-2 text-3xl font-bold text-white sm:text-4xl">
            Simple, Transparent Plans
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Every plan includes a unique Member ID (e.g., GYM001) and Digital QR Card.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`relative flex flex-col justify-between rounded-2xl border p-6 ${
                plan.name === "Quarterly"
                  ? "border-orange-500 bg-gradient-to-b from-orange-500/10 to-slate-900 shadow-xl shadow-orange-500/10"
                  : "border-slate-800 bg-slate-900/70"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold text-white">{plan.name}</h3>
                  {plan.badge && (
                    <span className="rounded-full bg-orange-500/20 px-3 py-1 text-xs font-bold text-orange-400">
                      {plan.badge}
                    </span>
                  )}
                </div>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold text-white">
                    ₹{plan.price.toLocaleString("en-IN")}
                  </span>
                  <span className="text-sm text-slate-400">
                    / {plan.durationDays} days
                  </span>
                </div>
                <ul className="mt-6 space-y-3">
                  {(plan.features || []).map((feat, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm text-slate-300">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href={`/register?plan=${plan.name}`}
                className={`mt-8 block rounded-xl py-3 text-center text-sm font-bold transition ${
                  plan.name === "Quarterly"
                    ? "bg-orange-500 text-slate-950 hover:bg-orange-400"
                    : "border border-slate-700 bg-slate-800 text-white hover:bg-slate-700"
                }`}
              >
                Choose {plan.name}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Sample Workout Preview */}
      {workouts.length > 0 && (
        <section className="border-t border-slate-800/80 bg-slate-900/30 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mb-8 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-orange-400">
                  Daily Routine &amp; Workout
                </span>
                <h2 className="mt-1 text-2xl font-bold text-white">
                  Structured Training Splits
                </h2>
              </div>
              <Link
                href="/login"
                className="text-sm font-semibold text-orange-400 hover:text-orange-300"
              >
                View Full Routine &amp; Diet Plans →
              </Link>
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              {workouts.map((w) => (
                <div
                  key={w._id}
                  className="rounded-2xl border border-slate-800 bg-slate-900 p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-orange-500/15 px-2.5 py-1 text-xs font-bold text-orange-400">
                      {w.day}
                    </span>
                    <span className="text-xs text-slate-400">{w.duration}</span>
                  </div>
                  <h3 className="mt-3 font-bold text-white">{w.title}</h3>
                  <ul className="mt-3 space-y-1.5 text-xs text-slate-400">
                    {(w.exercises || []).slice(0, 3).map((ex, i) => (
                      <li key={i}>
                        • {ex.name} ({ex.sets} × {ex.reps})
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Contact Footer */}
      <footer id="contact" className="border-t border-slate-800 bg-slate-950 py-14">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2">
              <Dumbbell className="h-5 w-5 text-orange-400" />
              <span className="text-lg font-bold text-white">{gymInfo.name}</span>
            </div>
            <p className="mt-3 text-sm text-slate-400">{gymInfo.tagline}</p>
          </div>
          <div className="space-y-2 text-sm text-slate-300">
            <p className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-orange-400" />
              <span>{gymInfo.contact?.address}</span>
            </p>
          </div>
          <div className="space-y-2 text-sm text-slate-300">
            <p className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-orange-400" />
              <span>{gymInfo.contact?.phone}</span>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-orange-400" />
              <span>{gymInfo.contact?.email}</span>
            </p>
          </div>
          <div className="space-y-2 text-sm text-slate-300">
            <p className="flex items-start gap-2">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-orange-400" />
              <span>{gymInfo.contact?.hours}</span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
