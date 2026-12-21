import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { getSession } from "@/lib/auth";

export async function GET(req, { params }) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await params;
    const memberId = id.toUpperCase();

    if (session.role !== "admin" && session.memberId !== memberId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const db = await getDb();
    const member = await db.collection("members").findOne({ memberId });
    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }
    return NextResponse.json({ member: { ...member, _id: member._id.toString() } });
  } catch (err) {
    console.error("GET member error:", err);
    return NextResponse.json({ error: "Failed to load member" }, { status: 500 });
  }
}

export async function PATCH(req, { params }) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await params;
    const memberId = id.toUpperCase();
    const body = await req.json();

    const allowed = {};
    for (const key of [
      "name",
      "phone",
      "plan",
      "membershipStatus",
      "expiryDate",
      "paymentStatus",
      "goal",
    ]) {
      if (body[key] !== undefined) allowed[key] = body[key];
    }

    const db = await getDb();
    await db.collection("members").updateOne({ memberId }, { $set: allowed });
    const updated = await db.collection("members").findOne({ memberId });
    return NextResponse.json({ member: { ...updated, _id: updated._id.toString() } });
  } catch (err) {
    console.error("PATCH member error:", err);
    return NextResponse.json({ error: "Failed to update member" }, { status: 500 });
  }
}

export async function DELETE(req, { params }) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await params;
    const memberId = id.toUpperCase();
    const db = await getDb();
    await db.collection("members").deleteOne({ memberId });
    await db.collection("users").deleteOne({ memberId });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE member error:", err);
    return NextResponse.json({ error: "Failed to delete member" }, { status: 500 });
  }
}
