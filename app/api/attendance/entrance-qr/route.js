import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { getSession, signEntranceQrToken } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const token = await signEntranceQrToken();
    const payload = JSON.stringify({
      type: "GYM_ENTRANCE",
      token,
    });

    const qrDataUrl = await QRCode.toDataURL(payload, {
      width: 360,
      margin: 2,
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
    });

    return NextResponse.json({
      qrDataUrl,
      entranceCode: payload,
    });
  } catch (err) {
    console.error("Entrance QR error:", err);
    return NextResponse.json(
      { error: "Failed to generate entrance QR." },
      { status: 500 }
    );
  }
}
