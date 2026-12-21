import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { getDb } from "@/lib/mongodb";
import { getSession } from "@/lib/auth";

export async function GET(req, { params }) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const memberId = id.toUpperCase();

    if (session.role !== "admin" && session.memberId !== memberId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const db = await getDb();
    const member = await db.collection("members").findOne({ memberId });
    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    // Security rule: never put personal information directly inside the QR code.
    const qrPayload = JSON.stringify({
      type: "MEMBER_PASS",
      token: member.qrToken,
    });

    const dataUrl = await QRCode.toDataURL(qrPayload, {
      width: 320,
      margin: 2,
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
    });

    return NextResponse.json({
      memberId: member.memberId,
      qrDataUrl: dataUrl,
    });
  } catch (err) {
    console.error("QR generation error:", err);
    return NextResponse.json({ error: "Failed to generate QR code" }, { status: 500 });
  }
}
