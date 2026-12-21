import { NextResponse } from "next/server";
import { getDb, getTodayDateString } from "@/lib/mongodb";
import {
  ensureSeeded,
  generateNextMemberId,
  generateSecureQrToken,
  calculateExpiryDate,
} from "@/lib/seed";
import { getSession, hashPassword } from "@/lib/auth";

export async function GET() {
  try {
    await ensureSeeded();
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const db = await getDb();
    const members = await db
      .collection("members")
      .find({})
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({
      members: members.map((m) => ({ ...m, _id: m._id.toString() })),
    });
  } catch (err) {
    console.error("GET members error:", err);
    return NextResponse.json({ error: "Failed to fetch members." }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    await ensureSeeded();
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const {
      name,
      email,
      phone,
      plan = "Monthly",
      goal = "General Fitness",
      password = "member123",
      paymentStatus = "Paid",
      joinDate,
      expiryDate,
    } = await req.json();

    if (!name || !phone) {
      return NextResponse.json(
        { error: "Name and phone number are required." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const memberId = await generateNextMemberId(db);
    const normalizedEmail = (email || `${memberId.toLowerCase()}@ironpulse.fit`)
      .trim()
      .toLowerCase();

    const existingUser = await db.collection("users").findOne({ email: normalizedEmail });
    if (existingUser) {
      return NextResponse.json(
        { error: "A user with this email already exists." },
        { status: 409 }
      );
    }

    const planDoc = await db.collection("plans").findOne({ name: plan });
    const feeAmount = planDoc ? planDoc.price : 1500;
    const qrToken = generateSecureQrToken();
    const start = joinDate || getTodayDateString();
    const end = expiryDate || calculateExpiryDate(plan, new Date(start));
    const isExpired = end < getTodayDateString();

    const memberDoc = {
      memberId,
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      plan,
      feeAmount,
      paymentStatus,
      qrToken,
      membershipStatus: isExpired ? "expired" : "active",
      joinDate: start,
      expiryDate: end,
      goal,
      createdAt: new Date(),
    };

    await db.collection("members").insertOne(memberDoc);

    const passwordHash = await hashPassword(password);
    await db.collection("users").insertOne({
      name: name.trim(),
      email: normalizedEmail,
      memberId,
      passwordHash,
      role: "member",
      createdAt: new Date(),
    });

    await db.collection("payments").insertOne({
      memberId,
      memberName: name.trim(),
      plan,
      amount: feeAmount,
      status: paymentStatus,
      method: paymentStatus === "Paid" ? "Cash" : "Pending",
      paidDate: paymentStatus === "Paid" ? start : null,
      dueDate: end,
      createdAt: new Date(),
    });

    return NextResponse.json({ member: memberDoc }, { status: 201 });
  } catch (err) {
    console.error("POST members error:", err);
    return NextResponse.json({ error: "Failed to create member." }, { status: 500 });
  }
}
