import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/mongodb";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  try {
    await ensureSeeded();
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ user: null }, { status: 200 });
    }

    let member = null;
    if (session.role === "member" && session.memberId) {
      const db = await getDb();
      member = await db
        .collection("members")
        .findOne({ memberId: session.memberId }, { projection: { _id: 0 } });
    }

    return NextResponse.json({
      user: {
        email: session.email,
        name: session.name,
        role: session.role,
        memberId: session.memberId || null,
      },
      member,
    });
  } catch (err) {
    console.error("Auth me error:", err);
    return NextResponse.json({ user: null }, { status: 500 });
  }
}
