import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb, getTodayDateString } from "@/lib/mongodb";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== "member" || !session.memberId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const db = await getDb();
    const prs = await db
      .collection("member_prs")
      .find({ memberId: session.memberId })
      .sort({ updatedAt: -1, createdAt: -1 })
      .toArray();

    return NextResponse.json({
      prs: prs.map((p) => ({ ...p, _id: p._id.toString() })),
    });
  } catch (err) {
    console.error("GET prs error:", err);
    return NextResponse.json({ error: "Failed to load PRs." }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const session = await getSession();
    if (!session || session.role !== "member" || !session.memberId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { exercise, weight, unit = "kg", notes = "", date } = await req.json();
    if (!exercise || !weight) {
      return NextResponse.json(
        { error: "Exercise name and PR weight/value are required." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const doc = {
      memberId: session.memberId,
      memberName: session.name,
      exercise: exercise.trim(),
      weight: String(weight).trim(),
      unit,
      notes: notes.trim(),
      date: date || getTodayDateString(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const res = await db.collection("member_prs").insertOne(doc);
    return NextResponse.json(
      { pr: { ...doc, _id: res.insertedId.toString() } },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST prs error:", err);
    return NextResponse.json({ error: "Failed to save PR." }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const session = await getSession();
    if (!session || session.role !== "member" || !session.memberId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "PR id is required." }, { status: 400 });
    }

    const db = await getDb();
    await db
      .collection("member_prs")
      .deleteOne({ _id: new ObjectId(id), memberId: session.memberId });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE prs error:", err);
    return NextResponse.json({ error: "Failed to delete PR." }, { status: 500 });
  }
}
