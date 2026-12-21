import { NextResponse } from "next/server";
import { getDb, getTodayDateString } from "@/lib/mongodb";
import { ensureSeeded, calculateExpiryDate } from "@/lib/seed";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    await ensureSeeded();
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const db = await getDb();
    const query = session.role === "admin" ? {} : { memberId: session.memberId };
    const payments = await db
      .collection("payments")
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json({
      payments: payments.map((p) => ({ ...p, _id: p._id.toString() })),
    });
  } catch (err) {
    console.error("GET payments error:", err);
    return NextResponse.json({ error: "Failed to fetch payments." }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { memberId, plan, amount, method = "UPI", status = "Paid" } = await req.json();
    if (!memberId || !plan) {
      return NextResponse.json(
        { error: "Member ID and plan are required." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const normalizedId = memberId.trim().toUpperCase();
    const member = await db.collection("members").findOne({ memberId: normalizedId });
    if (!member) {
      return NextResponse.json({ error: "Member not found." }, { status: 404 });
    }

    const planDoc = await db.collection("plans").findOne({ name: plan });
    const finalAmount = amount ? Number(amount) : planDoc?.price || 1500;
    const today = getTodayDateString();
    const newExpiry = calculateExpiryDate(plan, new Date());

    const paymentDoc = {
      memberId: normalizedId,
      memberName: member.name,
      plan,
      amount: finalAmount,
      status,
      method,
      paidDate: status === "Paid" ? today : null,
      dueDate: newExpiry,
      createdAt: new Date(),
    };

    const res = await db.collection("payments").insertOne(paymentDoc);

    if (status === "Paid") {
      await db.collection("members").updateOne(
        { memberId: normalizedId },
        {
          $set: {
            plan,
            feeAmount: finalAmount,
            paymentStatus: "Paid",
            membershipStatus: "active",
            expiryDate: newExpiry,
          },
        }
      );
    }

    return NextResponse.json({
      payment: { ...paymentDoc, _id: res.insertedId.toString() },
    });
  } catch (err) {
    console.error("POST payments error:", err);
    return NextResponse.json({ error: "Failed to record payment." }, { status: 500 });
  }
}
