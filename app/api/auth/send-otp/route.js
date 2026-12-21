import { NextResponse } from "next/server";
import crypto from "crypto";
import nodemailer from "nodemailer";
import { getDb } from "@/lib/mongodb";
import { ensureSeeded } from "@/lib/seed";
import { hashPassword } from "@/lib/auth";

export async function POST(req) {
  try {
    await ensureSeeded();
    const { email, name = "Member" } = await req.json();

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Please enter a valid Gmail / email address." },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    const db = await getDb();

    const existingUser = await db
      .collection("users")
      .findOne({ email: normalizedEmail });
    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please log in." },
        { status: 409 }
      );
    }

    const otp = String(crypto.randomInt(100000, 999999));
    const otpHash = await hashPassword(otp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await db.collection("otps").updateOne(
      { email: normalizedEmail },
      {
        $set: {
          email: normalizedEmail,
          otpHash,
          expiresAt,
          verified: false,
          attempts: 0,
          createdAt: new Date(),
        },
      },
      { upsert: true }
    );

    const gmailUser = process.env.GMAIL_USER;
    const gmailPass = process.env.GMAIL_APP_PASSWORD;

    if (gmailUser && gmailPass) {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: gmailUser,
          pass: gmailPass,
        },
      });

      await transporter.sendMail({
        from: `"IronPulse Fitness Club" <${gmailUser}>`,
        to: normalizedEmail,
        subject: "Your IronPulse Gym Registration OTP",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #0f172a; color: #f8fafc; border-radius: 12px;">
            <h2 style="color: #f97316; margin: 0 0 12px;">IronPulse Fitness Club</h2>
            <p>Hi ${name},</p>
            <p>Use the following 6-digit OTP to verify your email for gym registration. It is valid for <strong>10 minutes</strong>.</p>
            <div style="margin: 20px 0; padding: 16px; background: #1e293b; border-radius: 8px; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #fb923c;">
              ${otp}
            </div>
            <p style="font-size: 12px; color: #94a3b8;">If you didn't request this, you can safely ignore this email.</p>
          </div>
        `,
      });

      return NextResponse.json({
        mode: "gmail",
        message: `OTP sent to ${normalizedEmail}. Please check your inbox.`,
      });
    }

    // Demo fallback when GMAIL_USER / GMAIL_APP_PASSWORD are not yet configured in .env.local
    return NextResponse.json({
      mode: "demo",
      message: `Gmail SMTP not configured yet — showing instant Dev OTP for testing.`,
      devOtp: otp,
    });
  } catch (err) {
    console.error("Send OTP error:", err);
    return NextResponse.json(
      { error: "Failed to send OTP. Check Gmail SMTP credentials." },
      { status: 500 }
    );
  }
}
