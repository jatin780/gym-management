import { NextResponse } from "next/server";
import { getDb, getTodayDateString } from "@/lib/mongodb";
import { ensureSeeded } from "@/lib/seed";
import { getSession } from "@/lib/auth";

export async function GET(req) {
  try {
    await ensureSeeded();
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const range = searchParams.get("range") || "today";
    const db = await getDb();
    const today = getTodayDateString();

    if (session.role === "member") {
      const records = await db
        .collection("attendance")
        .find({ memberId: session.memberId })
        .sort({ date: -1, createdAt: -1 })
        .limit(30)
        .toArray();
      const checkedInToday = records.some((r) => r.date === today);
      return NextResponse.json({
        checkedInToday,
        records: records.map((r) => ({ ...r, _id: r._id.toString() })),
      });
    }

    // Admin view: summary + recent + range report
    const allMembers = await db
      .collection("members")
      .find({})
      .sort({ memberId: 1 })
      .toArray();

    const todayAttendance = await db
      .collection("attendance")
      .find({ date: today })
      .sort({ createdAt: -1 })
      .toArray();

    const presentIds = new Set(todayAttendance.map((a) => a.memberId));
    const presentCount = presentIds.size;
    const totalCount = allMembers.length;
    const absentCount = Math.max(0, totalCount - presentCount);

    // Recent status table (shows Present members first with time, then Absent members)
    const todayRoster = allMembers.map((m) => {
      const rec = todayAttendance.find((a) => a.memberId === m.memberId);
      return {
        memberId: m.memberId,
        name: m.name,
        plan: m.plan,
        status: rec ? "Present" : "Absent",
        checkInTime: rec ? rec.checkInTime : "-",
        method: rec ? rec.method : "-",
        date: today,
      };
    });

    // Range filter for report
    const startDate = new Date();
    if (range === "week") {
      startDate.setDate(startDate.getDate() - 7);
    } else if (range === "month") {
      startDate.setDate(startDate.getDate() - 30);
    }
    const startStr =
      range === "today" ? today : startDate.toISOString().split("T")[0];

    const reportRecords = await db
      .collection("attendance")
      .find({ date: { $gte: startStr } })
      .sort({ date: -1, createdAt: -1 })
      .toArray();

    return NextResponse.json({
      summary: {
        present: presentCount,
        absent: absentCount,
        total: totalCount,
        date: today,
      },
      todayRoster,
      reportRecords: reportRecords.map((r) => ({ ...r, _id: r._id.toString() })),
    });
  } catch (err) {
    console.error("GET attendance error:", err);
    return NextResponse.json({ error: "Failed to load attendance." }, { status: 500 });
  }
}
