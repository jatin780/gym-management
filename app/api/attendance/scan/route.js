import { NextResponse } from "next/server";
import { getDb, getTodayDateString, formatCheckInTime } from "@/lib/mongodb";
import { getSession } from "@/lib/auth";

export async function POST(req) {
  try {
    // Security rule: Only authorized gym staff should access the scanner.
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json(
        { error: "Unauthorized: Only gym staff can scan member QR codes." },
        { status: 401 }
      );
    }

    const { qrData, memberIdFallback } = await req.json();
    const db = await getDb();

    let member = null;

    if (qrData) {
      let token = qrData.trim();
      try {
        const parsed = JSON.parse(qrData);
        if (parsed.type === "MEMBER_PASS" && parsed.token) {
          token = parsed.token;
        }
      } catch {
        // Raw token string fallback
      }
      member = await db.collection("members").findOne({ qrToken: token });
    } else if (memberIdFallback) {
      member = await db
        .collection("members")
        .findOne({ memberId: memberIdFallback.trim().toUpperCase() });
    }

    if (!member) {
      return NextResponse.json(
        { error: "Invalid QR code or Member ID not found." },
        { status: 404 }
      );
    }

    const today = getTodayDateString();

    // Security rule: Verify membership validity on the server & reject expired memberships.
    if (member.membershipStatus !== "active" || (member.expiryDate && member.expiryDate < today)) {
      return NextResponse.json(
        {
          error: `Membership EXPIRED for ${member.name} (${member.memberId}). Expired on ${member.expiryDate}. Please renew before entry.`,
          rejected: true,
          member: {
            memberId: member.memberId,
            name: member.name,
            plan: member.plan,
            expiryDate: member.expiryDate,
            membershipStatus: "expired",
          },
        },
        { status: 403 }
      );
    }

    // Security rule: Prevent duplicate attendance for the same member on the same day.
    const existing = await db.collection("attendance").findOne({
      memberId: member.memberId,
      date: today,
    });

    if (existing) {
      return NextResponse.json(
        {
          error: `${member.name} (${member.memberId}) is already marked PRESENT today at ${existing.checkInTime}.`,
          duplicate: true,
          attendance: { ...existing, _id: existing._id.toString() },
          member: {
            memberId: member.memberId,
            name: member.name,
            plan: member.plan,
            expiryDate: member.expiryDate,
          },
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
      method: "admin-scan",
      status: "Present",
      createdAt: new Date(),
    };

    const res = await db.collection("attendance").insertOne(record);

    return NextResponse.json({
      message: `Attendance marked PRESENT for ${member.name}`,
      attendance: { ...record, _id: res.insertedId.toString() },
      member: {
        memberId: member.memberId,
        name: member.name,
        plan: member.plan,
        expiryDate: member.expiryDate,
        photoUrl: member.photoUrl || "",
      },
    });
  } catch (err) {
    console.error("Admin scan error:", err);
    return NextResponse.json({ error: "Failed to process QR scan." }, { status: 500 });
  }
}
