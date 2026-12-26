import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { getSession, hashPassword, verifyPassword } from "@/lib/auth";

export async function POST(req) {
  try {
    const session = await getSession();
    if (!session || session.role !== "member" || !session.memberId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { currentPassword, newPassword } = await req.json();
    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: "Current password and new password are required." },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: "New password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const user = await db
      .collection("users")
      .findOne({ memberId: session.memberId, role: "member" });

    if (!user) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    const valid = await verifyPassword(currentPassword, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 401 }
      );
    }

    const passwordHash = await hashPassword(newPassword);
    await db
      .collection("users")
      .updateOne({ _id: user._id }, { $set: { passwordHash } });

    return NextResponse.json({ message: "Password updated successfully!" });
  } catch (err) {
    console.error("Change member password error:", err);
    return NextResponse.json(
      { error: "Failed to change password." },
      { status: 500 }
    );
  }
}
