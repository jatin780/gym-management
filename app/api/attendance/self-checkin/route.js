import { NextResponse } from "next/server";
import { getDb, getTodayDateString, formatCheckInTime } from "@/lib/mongodb";
import { getSession, verifyEntranceQrToken } from "@/lib/auth";

export async function POST(req) {
  try {
    const session = await getSession();
    if (!session || session.role !== "member" || !session.memberId) {
      return NextResponse.json(
        { error: "Please log in as a member to use self check-in." },
        { status: 401 }
      );
    }

    const { qrData } = await req.json();
    if (!qrData) {
      return NextResponse.json({ error: "QR code data is required." }, { status: 400 });
    }

    let entranceToken = qrData.trim();
    try {
      const parsed = JSON.parse(qrData);
      if (parsed.type === "GYM_ENTRANCE" && parsed.token) {
        entranceToken = parsed.token;
      }
    } catch {
      // Raw token fallback
    }

    const isValidEntrance = await verifyEntranceQrToken(entranceToken);
    if (!isValidEntrance) {
      return NextResponse.json(
        { error: "Invalid or expired Gym Entrance QR code. Please scan the front-desk QR." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const member = await db
      .collection("members")
      .findOne({ memberId: session.memberId });

    if (!member) {
      return NextResponse.json({ error: "Member profile not found." }, { status: 404 });
    }

    const today = getTodayDateString();

    if (member.membershipStatus !== "active" || (member.expiryDate && member.expiryDate < today)) {
      return NextResponse.json(
        {
          error: `Your membership expired on ${member.expiryDate}. Please renew at the front desk.`,
          rejected: true,
        },
        { status: 403 }
      );
    }

    const existing = await db.collection("attendance").findOne({
      memberId: member.memberId,
      date: today,
    });

    if (existing) {
      return NextResponse.json(
        {
          error: `You are already checked in today at ${existing.checkInTime}.`,
          duplicate: true,
          attendance: { ...existing, _id: existing._id.toString() },
        },
        { status: 409 }
      );
    }

    const checkInTime = formatCheckInTime();
    const record = {
      memberId: member.memberId,
      memberName: member.name,
      date: today,
      checkInTime,
      method: "self-scan",
      status: "Present",
      createdAt: new Date(),
    };

    const res = await db.collection("attendance").insertOne(record);

    return NextResponse.json({
      message: `Check-in successful! Marked PRESENT at ${checkInTime}.`,
      attendance: { ...record, _id: res.insertedId.toString() },
    });
  } catch (err) {
    console.error("Self checkin error:", err);
    return NextResponse.json({ error: "Self check-in failed." }, { status: 500 });
  }
}
