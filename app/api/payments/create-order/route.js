import { NextResponse } from "next/server";
import Razorpay from "razorpay";
import { getDb } from "@/lib/mongodb";
import { ensureSeeded } from "@/lib/seed";

export async function POST(req) {
  try {
    await ensureSeeded();
    const { plan = "Monthly" } = await req.json();
    const db = await getDb();
    const planDoc = await db.collection("plans").findOne({ name: plan });
    const amountInr = planDoc ? planDoc.price : 1500;
    const amountPaise = amountInr * 100;

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (keyId && keySecret) {
      const razorpay = new Razorpay({
        key_id: keyId,
        key_secret: keySecret,
      });

      const order = await razorpay.orders.create({
        amount: amountPaise,
        currency: "INR",
        receipt: `gym_${Date.now()}`,
        notes: { plan },
      });

      return NextResponse.json({
        demoMode: false,
        keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || keyId,
        orderId: order.id,
        amount: order.amount,
        amountInr,
        currency: order.currency,
        plan,
      });
    }

    // Demo fallback when Razorpay keys are not yet configured in .env.local
    return NextResponse.json({
      demoMode: true,
      keyId: "rzp_test_demo_mode",
      orderId: `order_demo_${Date.now()}`,
      amount: amountPaise,
      amountInr,
      currency: "INR",
      plan,
    });
  } catch (err) {
    console.error("Create order error:", err);
    return NextResponse.json(
      { error: "Failed to create payment order." },
      { status: 500 }
    );
  }
}
