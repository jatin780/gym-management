import { NextResponse } from "next/server";
import { getDb, getTodayDateString } from "@/lib/mongodb";
import { ensureSeeded } from "@/lib/seed";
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
    const logs = await db
      .collection("workout_logs")
      .find(query)
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();

    return NextResponse.json({
      logs: logs.map((l) => ({ ...l, _id: l._id.toString() })),
    });
  } catch (err) {
    console.error("GET workout-logs error:", err);
    return NextResponse.json({ error: "Failed to load workout logs." }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { memberId, workoutTitle, duration, exercisesCount, notes, date } =
      await req.json();
    const targetMemberId =
      session.role === "admin" && memberId ? memberId.toUpperCase() : session.memberId;

    if (!targetMemberId || !workoutTitle) {
      return NextResponse.json(
        { error: "Member ID and workout title are required." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const member = await db
      .collection("members")
      .findOne({ memberId: targetMemberId });

    const doc = {
      memberId: targetMemberId,
      memberName: member?.name || session.name,
      workoutTitle,
      duration: duration || "45 mins",
      exercisesCount: Number(exercisesCount) > 0 ? Number(exercisesCount) : 1,
      notes: notes || "",
      date: date || getTodayDateString(),
      createdAt: new Date(),
    };

    const res = await db.collection("workout_logs").insertOne(doc);
    return NextResponse.json(
      { log: { ...doc, _id: res.insertedId.toString() } },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST workout-logs error:", err);
    return NextResponse.json({ error: "Failed to save workout log." }, { status: 500 });
  }
}
