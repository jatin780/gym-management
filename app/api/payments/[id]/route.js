import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb, getTodayDateString } from "@/lib/mongodb";
import { calculateExpiryDate } from "@/lib/seed";
import { getSession } from "@/lib/auth";

export async function PATCH(req, { params }) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const { status, method } = await req.json();
    const db = await getDb();

    const payment = await db.collection("payments").findOne({ _id: new ObjectId(id) });
    if (!payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    const today = getTodayDateString();
    const update = { status };
    if (method) update.method = method;
    if (status === "Paid") update.paidDate = today;

    await db.collection("payments").updateOne({ _id: new ObjectId(id) }, { $set: update });

    if (status === "Paid") {
      const newExpiry = calculateExpiryDate(payment.plan, new Date());
      await db.collection("members").updateOne(
        { memberId: payment.memberId },
        {
          $set: {
            paymentStatus: "Paid",
            membershipStatus: "active",
            expiryDate: newExpiry,
          },
        }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH payment error:", err);
    return NextResponse.json({ error: "Failed to update payment" }, { status: 500 });
  }
}
