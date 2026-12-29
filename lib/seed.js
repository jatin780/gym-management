import crypto from "crypto";
import { getDb, getTodayDateString } from "./mongodb";
import { hashPassword } from "./auth";

export function generateSecureQrToken() {
  return crypto.randomBytes(24).toString("hex");
}

export async function generateNextMemberId(db) {
  const members = await db
    .collection("members")
    .find({}, { projection: { memberId: 1 } })
    .toArray();

  let maxNum = 0;
  for (const m of members) {
    const match = /^GYM(\d+)$/i.exec(m.memberId || "");
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  }
  const nextNum = maxNum + 1;
  return `GYM${String(nextNum).padStart(3, "0")}`;
}

export function calculateExpiryDate(planName, fromDate = new Date()) {
  const daysMap = {
    Monthly: 30,
    Quarterly: 90,
    "4 Months": 120,
    Yearly: 365,
  };
  const days = daysMap[planName] || 30;
  const expiry = new Date(fromDate);
  expiry.setDate(expiry.getDate() + days);
  return expiry.toISOString().split("T")[0];
}

let seedPromise = null;

export async function ensureSeeded() {
  if (seedPromise) return seedPromise;
  seedPromise = runSeed().catch((err) => {
    seedPromise = null;
    console.error("Seed error:", err);
  });
  return seedPromise;
}

async function runSeed() {
  const db = await getDb();

  const gymInfoExists = await db
    .collection("gym_info")
    .findOne({ _id: "main" }, { projection: { _id: 1 } });
  if (gymInfoExists) {
    // Already seeded — skip all remaining seed checks for fast cold starts
    return;
  }

  if (!gymInfoExists) {
    await db.collection("gym_info").insertOne({
      _id: "main",
      name: "The Fitness Club Ambah",
      tagline: "Forge Strength. Elevate Discipline. Transform Daily.",
      logoText: "IP",
      logoUrl: "",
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
          type: "image",
          url: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=900&q=80",
          caption: "Calibrated plates, competition racks, and shock-absorbent platforms.",
        },
        {
          title: "Cardio & Conditioning Turf",
          type: "image",
          url: "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=900&q=80",
          caption: "Assault bikes, Concept2 rowers, and 25m sled turf.",
        },
        {
          title: "Personal Training Studio",
          type: "image",
          url: "https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=900&q=80",
          caption: "1-on-1 coaching, mobility assessment, and form correction.",
        },
        {
          title: "Strength & Hypertrophy Floor",
          type: "image",
          url: "https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=900&q=80",
          caption: "Custom dumbbells up to 60 kg and plate-loaded machines.",
        },
      ],
      videoUrl: "https://www.youtube.com/embed/gey73xiS8F4",
      updatedAt: new Date(),
    });
  }

  const plansCount = await db.collection("plans").countDocuments();
  if (plansCount === 0) {
    await db.collection("plans").insertMany([
      {
        name: "Monthly",
        durationDays: 30,
        price: 1500,
        badge: "Starter",
        features: [
          "Full Gym Floor & Cardio Access",
          "Digital QR Membership Pass",
          "Daily Workout Schedule Access",
          "Locker & Shower Facilities",
        ],
      },
      {
        name: "Quarterly",
        durationDays: 90,
        price: 4000,
        badge: "Most Popular",
        features: [
          "Everything in Monthly Plan",
          "Custom Diet & Macro Plan",
          "Bi-Weekly Body Composition Check",
          "Save ₹500 vs Monthly",
        ],
      },
      {
        name: "4 Months",
        durationDays: 120,
        price: 5000,
        badge: "4-Month Value",
        features: [
          "Everything in Quarterly Plan",
          "120 Days Full Gym Access",
          "Digital QR Membership Pass",
        ],
      },
      {
        name: "Yearly",
        durationDays: 365,
        price: 13500,
        badge: "Best Value",
        features: [
          "Everything in Quarterly Plan",
          "2 Personal Training Sessions / Month",
          "Priority Coach Support",
          "Save ₹4,500 vs Monthly",
        ],
      },
    ]);
  }

  const adminExists = await db.collection("users").findOne({ role: "admin" });
  if (!adminExists) {
    const adminPasswordHash = await hashPassword("admin123");
    await db.collection("users").insertOne({
      name: "Vikram Mehta (Admin)",
      email: "admin@ironpulse.fit",
      passwordHash: adminPasswordHash,
      role: "admin",
      createdAt: new Date(),
    });
  }

  const membersCount = await db.collection("members").countDocuments();
  if (membersCount === 0) {
    const memberPasswordHash = await hashPassword("member123");
    const today = getTodayDateString();
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = yesterdayDate.toISOString().split("T")[0];

    const sampleMembers = [
      {
        memberId: "GYM001",
        name: "Jatin Sharma",
        email: "jatin@ironpulse.fit",
        phone: "9876543210",
        plan: "Monthly",
        feeAmount: 1500,
        paymentStatus: "Paid",
        qrToken: generateSecureQrToken(),
        membershipStatus: "active",
        joinDate: "2026-12-01",
        expiryDate: "2027-01-19",
        goal: "Muscle Gain",
        createdAt: new Date(),
      },
      {
        memberId: "GYM002",
        name: "Rahul Verma",
        email: "rahul@ironpulse.fit",
        phone: "9876543211",
        plan: "Quarterly",
        feeAmount: 4000,
        paymentStatus: "Paid",
        qrToken: generateSecureQrToken(),
        membershipStatus: "active",
        joinDate: "2026-12-15",
        expiryDate: "2027-03-15",
        goal: "Strength & Conditioning",
        createdAt: new Date(),
      },
      {
        memberId: "GYM003",
        name: "Aman Gupta",
        email: "aman@ironpulse.fit",
        phone: "9876543212",
        plan: "Yearly",
        feeAmount: 13500,
        paymentStatus: "Pending",
        qrToken: generateSecureQrToken(),
        membershipStatus: "active",
        joinDate: "2026-11-01",
        expiryDate: "2027-11-01",
        goal: "Fat Loss",
        createdAt: new Date(),
      },
      {
        memberId: "GYM004",
        name: "Priya Nair",
        email: "priya@ironpulse.fit",
        phone: "9876543213",
        plan: "Monthly",
        feeAmount: 1500,
        paymentStatus: "Overdue",
        qrToken: generateSecureQrToken(),
        membershipStatus: "expired",
        joinDate: "2026-10-30",
        expiryDate: "2026-11-30",
        goal: "General Fitness",
        createdAt: new Date(),
      },
    ];

    await db.collection("members").insertMany(sampleMembers);

    await db.collection("users").insertMany(
      sampleMembers.map((m) => ({
        name: m.name,
        email: m.email,
        memberId: m.memberId,
        passwordHash: memberPasswordHash,
        role: "member",
        createdAt: new Date(),
      }))
    );

    await db.collection("payments").insertMany([
      {
        memberId: "GYM001",
        memberName: "Jatin Sharma",
        plan: "Monthly",
        amount: 1500,
        status: "Paid",
        method: "UPI",
        paidDate: "2026-12-01",
        dueDate: "2027-01-19",
        createdAt: new Date(),
      },
      {
        memberId: "GYM002",
        memberName: "Rahul Verma",
        plan: "Quarterly",
        amount: 4000,
        status: "Paid",
        method: "Card",
        paidDate: "2026-12-15",
        dueDate: "2027-03-15",
        createdAt: new Date(),
      },
      {
        memberId: "GYM003",
        memberName: "Aman Gupta",
        plan: "Yearly",
        amount: 13500,
        status: "Pending",
        method: "Cash",
        paidDate: null,
        dueDate: "2026-12-25",
        createdAt: new Date(),
      },
      {
        memberId: "GYM004",
        memberName: "Priya Nair",
        plan: "Monthly",
        amount: 1500,
        status: "Overdue",
        method: "UPI",
        paidDate: null,
        dueDate: "2026-11-30",
        createdAt: new Date(),
      },
    ]);

    await db.collection("attendance").insertMany([
      {
        memberId: "GYM001",
        memberName: "Jatin Sharma",
        date: today,
        checkInTime: "06:30 AM",
        method: "admin-scan",
        status: "Present",
        createdAt: new Date(),
      },
      {
        memberId: "GYM002",
        memberName: "Rahul Verma",
        date: today,
        checkInTime: "07:15 AM",
        method: "self-scan",
        status: "Present",
        createdAt: new Date(),
      },
      {
        memberId: "GYM001",
        memberName: "Jatin Sharma",
        date: yesterday,
        checkInTime: "06:45 PM",
        method: "admin-scan",
        status: "Present",
        createdAt: new Date(),
      },
      {
        memberId: "GYM003",
        memberName: "Aman Gupta",
        date: yesterday,
        checkInTime: "07:30 PM",
        method: "self-scan",
        status: "Present",
        createdAt: new Date(),
      },
    ]);
  }

  const routinesCount = await db.collection("routines").countDocuments();
  if (routinesCount === 0) {
    await db.collection("routines").insertMany([
      {
        type: "workout",
        day: "Monday",
        title: "Push Day — Chest, Shoulders & Triceps",
        duration: "60 mins",
        level: "All Levels",
        exercises: [
          { name: "Barbell Bench Press", sets: "4", reps: "8-10", rest: "90s" },
          { name: "Incline Dumbbell Press", sets: "3", reps: "10-12", rest: "75s" },
          { name: "Overhead Shoulder Press", sets: "4", reps: "8-10", rest: "90s" },
          { name: "Lateral Raises", sets: "3", reps: "15", rest: "45s" },
          { name: "Rope Tricep Pushdowns", sets: "3", reps: "12-15", rest: "45s" },
        ],
      },
      {
        type: "workout",
        day: "Tuesday",
        title: "Pull Day — Back, Rear Delts & Biceps",
        duration: "60 mins",
        level: "All Levels",
        exercises: [
          { name: "Deadlifts / Rack Pulls", sets: "4", reps: "6-8", rest: "120s" },
          { name: "Lat Pulldowns", sets: "4", reps: "10-12", rest: "75s" },
          { name: "Seated Cable Rows", sets: "3", reps: "12", rest: "75s" },
          { name: "Face Pulls", sets: "3", reps: "15", rest: "45s" },
          { name: "Barbell / Dumbbell Curls", sets: "3", reps: "12", rest: "60s" },
        ],
      },
      {
        type: "workout",
        day: "Wednesday",
        title: "Leg Day — Quads, Hamstrings & Calves",
        duration: "65 mins",
        level: "Intermediate",
        exercises: [
          { name: "Barbell Back Squats", sets: "4", reps: "8-10", rest: "120s" },
          { name: "Romanian Deadlifts", sets: "3", reps: "10-12", rest: "90s" },
          { name: "Leg Press", sets: "3", reps: "12-15", rest: "75s" },
          { name: "Walking Lunges", sets: "3", reps: "12/leg", rest: "60s" },
          { name: "Standing Calf Raises", sets: "4", reps: "15-20", rest: "45s" },
        ],
      },
      {
        type: "workout",
        day: "Thursday",
        title: "Core, Conditioning & Mobility",
        duration: "45 mins",
        level: "All Levels",
        exercises: [
          { name: "Rowing Machine Intervals", sets: "5", reps: "500m", rest: "60s" },
          { name: "Hanging Leg Raises", sets: "3", reps: "12-15", rest: "45s" },
          { name: "Plank Hold", sets: "3", reps: "60s", rest: "45s" },
          { name: "Kettlebell Swings", sets: "4", reps: "20", rest: "60s" },
        ],
      },
      {
        type: "workout",
        day: "Friday",
        title: "Upper Body Hypertrophy",
        duration: "55 mins",
        level: "All Levels",
        exercises: [
          { name: "Pull-Ups / Assisted Pull-Ups", sets: "4", reps: "8-12", rest: "90s" },
          { name: "Dumbbell Chest Flyes", sets: "3", reps: "12-15", rest: "60s" },
          { name: "Arnold Press", sets: "3", reps: "10-12", rest: "75s" },
          { name: "Hammer Curls + Skullcrushers", sets: "3", reps: "12 each", rest: "60s" },
        ],
      },
      {
        type: "workout",
        day: "Saturday",
        title: "Full Body Athletic Circuit",
        duration: "50 mins",
        level: "All Levels",
        exercises: [
          { name: "Goblet Squats", sets: "3", reps: "15", rest: "60s" },
          { name: "Push-Ups", sets: "3", reps: "15-20", rest: "45s" },
          { name: "Sled Push / Farmers Walk", sets: "4", reps: "30m", rest: "60s" },
          { name: "Battle Ropes", sets: "4", reps: "30s", rest: "45s" },
        ],
      },
      {
        type: "diet",
        goal: "Lean Muscle Gain",
        calories: "2,600 kcal",
        macros: "170g Protein • 300g Carbs • 75g Fats",
        meals: [
          { time: "07:30 AM (Breakfast)", items: "4 Egg Whites + 2 Whole Eggs, 60g Oats with Milk & Banana" },
          { time: "11:00 AM (Pre-Lunch)", items: "Handful of Almonds, 1 Apple, Green Tea" },
          { time: "01:30 PM (Lunch)", items: "180g Chicken Breast / Paneer, 200g Brown Rice, Dal & Mixed Salad" },
          { time: "05:30 PM (Pre-Workout)", items: "2 Brown Bread Slices with Peanut Butter + Black Coffee" },
          { time: "08:00 PM (Post-Workout / Dinner)", items: "1 Scoop Whey Protein, 150g Grilled Fish/Tofu, Sweet Potato & Broccoli" },
        ],
      },
      {
        type: "diet",
        goal: "Fat Loss & Toning",
        calories: "1,850 kcal",
        macros: "150g Protein • 160g Carbs • 55g Fats",
        meals: [
          { time: "08:00 AM (Breakfast)", items: "3 Boiled Eggs / Moong Dal Chilla + Mint Chutney" },
          { time: "11:30 AM (Snack)", items: "150g Greek Yogurt / Curd with Chia Seeds" },
          { time: "01:30 PM (Lunch)", items: "150g Grilled Chicken/Paneer, 2 Multigrain Rotis, Cucumber Salad" },
          { time: "05:00 PM (Pre-Workout)", items: "1 Pear + Black Coffee" },
          { time: "08:00 PM (Dinner)", items: "Clear Vegetable Soup, 150g Tofu/Fish, Steamed Greens" },
        ],
      },
    ]);
  }
}
