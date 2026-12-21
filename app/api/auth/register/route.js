import { NextResponse } from "next/server";
import crypto from "crypto";
import { getDb, getTodayDateString } from "@/lib/mongodb";
import {
  ensureSeeded,
  generateNextMemberId,
  generateSecureQrToken,
  calculateExpiryDate,
} from "@/lib/seed";
import {
  hashPassword,
  signSessionToken,
  verifyOtpVerifiedToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST(req) {
  try {
    await ensureSeeded();
    const {
      name,
      email,
      phone,
      password,
      plan = "Monthly",
      goal = "General Fitness",
      otpVerificationToken,
      paymentDetails,
    } = await req.json();

    if (!name || !email || !phone || !password) {
      return NextResponse.json(
        { error: "Name, email, phone, and password are required." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    // 1. Verify Gmail OTP token
    const isOtpValid = await verifyOtpVerifiedToken(
      otpVerificationToken,
      normalizedEmail
    );
    if (!isOtpValid) {
      return NextResponse.json(
        { error: "Email OTP verification is required before registration." },
        { status: 403 }
      );
    }

    // 2. Verify Razorpay payment
    if (!paymentDetails) {
      return NextResponse.json(
        { error: "Membership payment is required to complete registration." },
        { status: 402 }
      );
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!paymentDetails.demoMode && keySecret) {
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
        paymentDetails;
      const expected = crypto
        .createHmac("sha256", keySecret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest("hex");
      if (expected !== razorpay_signature) {
        return NextResponse.json(
          { error: "Invalid Razorpay payment signature." },
          { status: 400 }
        );
      }
    }

    const db = await getDb();

    const existingUser = await db
      .collection("users")
      .findOne({ email: normalizedEmail });
    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const planDoc = await db.collection("plans").findOne({ name: plan });
    const feeAmount = planDoc ? planDoc.price : 1500;
    const memberId = await generateNextMemberId(db);
    const qrToken = generateSecureQrToken();
    const joinDate = getTodayDateString();
    const expiryDate = calculateExpiryDate(plan);
    const passwordHash = await hashPassword(password);

    const memberDoc = {
      memberId,
      name: name.trim(),
      email: normalizedEmail,
      emailVerified: true,
      phone: phone.trim(),
      plan,
      feeAmount,
      paymentStatus: "Paid",
      qrToken,
      membershipStatus: "active",
      joinDate,
      expiryDate,
      goal,
      createdAt: new Date(),
    };

    await db.collection("members").insertOne(memberDoc);

    const userInsert = await db.collection("users").insertOne({
      name: name.trim(),
      email: normalizedEmail,
      memberId,
      passwordHash,
      role: "member",
      emailVerified: true,
      createdAt: new Date(),
    });

    await db.collection("payments").insertOne({
      memberId,
      memberName: name.trim(),
      plan,
      amount: feeAmount,
      status: "Paid",
      method: paymentDetails.demoMode ? "Razorpay (Demo)" : "Razorpay",
      razorpayOrderId: paymentDetails.razorpay_order_id,
      razorpayPaymentId:
        paymentDetails.razorpay_payment_id || `pay_demo_${Date.now()}`,
      paidDate: joinDate,
      dueDate: expiryDate,
      createdAt: new Date(),
    });

    const token = await signSessionToken({
      userId: userInsert.insertedId.toString(),
      email: normalizedEmail,
      name: name.trim(),
      role: "member",
      memberId,
    });

    const response = NextResponse.json({
      user: {
        email: normalizedEmail,
        name: name.trim(),
        role: "member",
        memberId,
      },
      member: {
        memberId,
        name: name.trim(),
        plan,
        expiryDate,
        membershipStatus: "active",
      },
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
