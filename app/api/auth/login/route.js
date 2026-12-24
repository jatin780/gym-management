import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { ensureSeeded } from "@/lib/seed";
import { verifyPassword, signSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function POST(req) {
  try {
    await ensureSeeded();
    const { identifier, password, loginType } = await req.json();

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Email/Member ID and password are required." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const normalized = identifier.trim();

    const user = await db.collection("users").findOne({
      $or: [
        { email: normalized.toLowerCase() },
        { memberId: normalized.toUpperCase() },
      ],
    });

    if (!user) {
      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }

    if (loginType && user.role !== loginType) {
      return NextResponse.json(
        {
          error:
            loginType === "admin"
              ? "This account is not an Admin account. Please use Member Login."
              : "Please use the Admin Login tab for staff accounts.",
        },
        { status: 403 }
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }

    const token = await signSessionToken({
      userId: user._id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
      memberId: user.memberId || null,
    });

    const response = NextResponse.json({
      user: {
        email: user.email,
        name: user.name,
        role: user.role,
        memberId: user.memberId || null,
      },
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return response;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Failed to login." }, { status: 500 });
  }
}
