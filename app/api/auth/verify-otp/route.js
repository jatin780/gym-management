import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { verifyPassword, signOtpVerifiedToken } from "@/lib/auth";

export async function POST(req) {
  try {
    const { email, otp } = await req.json();
    if (!email || !otp) {
      return NextResponse.json(
        { error: "Email and 6-digit OTP are required." },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    const db = await getDb();
    const record = await db.collection("otps").findOne({ email: normalizedEmail });

    if (!record) {
      return NextResponse.json(
        { error: "No OTP found for this email. Please request a new OTP." },
        { status: 404 }
      );
    }

    if (new Date() > new Date(record.expiresAt)) {
      return NextResponse.json(
        { error: "OTP has expired. Please request a new one." },
        { status: 400 }
      );
    }

    if (record.attempts >= 5) {
      return NextResponse.json(
        { error: "Too many failed attempts. Please request a new OTP." },
        { status: 429 }
      );
    }

    const isValid = await verifyPassword(otp.trim(), record.otpHash);
    if (!isValid) {
      await db
        .collection("otps")
        .updateOne({ email: normalizedEmail }, { $inc: { attempts: 1 } });
      return NextResponse.json({ error: "Invalid OTP. Please try again." }, { status: 400 });
    }

    await db
      .collection("otps")
      .updateOne({ email: normalizedEmail }, { $set: { verified: true } });

    const otpVerificationToken = await signOtpVerifiedToken(normalizedEmail);

    return NextResponse.json({
      verified: true,
      otpVerificationToken,
      message: "Email verified successfully!",
    });
  } catch (err) {
    console.error("Verify OTP error:", err);
    return NextResponse.json({ error: "Failed to verify OTP." }, { status: 500 });
  }
}
