import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { ensureSeeded } from "@/lib/seed";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    await ensureSeeded();
    const db = await getDb();
    const plans = await db.collection("plans").find({}).toArray();
    return NextResponse.json({
      plans: plans.map((p) => ({ ...p, _id: p._id.toString() })),
    });
  } catch (err) {
    console.error("GET plans error:", err);
    return NextResponse.json({ error: "Failed to load plans." }, { status: 500 });
  }
}

export async function PUT(req) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { name, price, durationDays, features, badge } = await req.json();
    const db = await getDb();
    await db.collection("plans").updateOne(
      { name },
      { $set: { price: Number(price), durationDays: Number(durationDays), features, badge } },
      { upsert: true }
    );
    const plans = await db.collection("plans").find({}).toArray();
    return NextResponse.json({
      plans: plans.map((p) => ({ ...p, _id: p._id.toString() })),
    });
  } catch (err) {
    console.error("PUT plans error:", err);
    return NextResponse.json({ error: "Failed to update plan." }, { status: 500 });
  }
}
