import { NextResponse } from "next/server";
import crypto from "crypto";
import { getDb, getTodayDateString } from "@/lib/mongodb";
import { calculateExpiryDate } from "@/lib/seed";
import { getSession } from "@/lib/auth";

export async function POST(req) {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      demoMode,
      plan,
      purpose = "renewal",
    } = await req.json();

    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!demoMode && keySecret) {
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return NextResponse.json(
          { error: "Missing Razorpay payment signature details." },
          { status: 400 }
        );
      }

      const expectedSignature = crypto
        .createHmac("sha256", keySecret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest("hex");

      if (expectedSignature !== razorpay_signature) {
        return NextResponse.json(
          { error: "Payment signature verification failed!" },
          { status: 400 }
        );
      }
    }

    // If this is a renewal from an already-logged-in member, record payment & extend membership
    if (purpose === "renewal") {
      const session = await getSession();
      if (!session || !session.memberId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      const db = await getDb();
      const member = await db
        .collection("members")
        .findOne({ memberId: session.memberId });
      if (!member) {
        return NextResponse.json({ error: "Member not found." }, { status: 404 });
      }

      const selectedPlan = plan || member.plan || "Monthly";
      const planDoc = await db.collection("plans").findOne({ name: selectedPlan });
      const amount = planDoc ? planDoc.price : 1500;
      const today = getTodayDateString();
      const newExpiry = calculateExpiryDate(selectedPlan, new Date());

      await db.collection("payments").insertOne({
        memberId: member.memberId,
        memberName: member.name,
        plan: selectedPlan,
        amount,
        status: "Paid",
        method: demoMode ? "Razorpay (Demo)" : "Razorpay",
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id || `pay_demo_${Date.now()}`,
        paidDate: today,
        dueDate: newExpiry,
        createdAt: new Date(),
      });

      await db.collection("members").updateOne(
        { memberId: member.memberId },
        {
          $set: {
            plan: selectedPlan,
            feeAmount: amount,
            paymentStatus: "Paid",
            membershipStatus: "active",
            expiryDate: newExpiry,
          },
        }
      );

      return NextResponse.json({
        verified: true,
        message: `Payment verified! ${selectedPlan} plan activated until ${newExpiry}.`,
        expiryDate: newExpiry,
      });
    }

    return NextResponse.json({ verified: true });
  } catch (err) {
    console.error("Verify payment error:", err);
    return NextResponse.json(
      { error: "Failed to verify payment." },
      { status: 500 }
    );
  }
}
