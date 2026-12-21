import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import {
  getSession,
  hashPassword,
  verifyPassword,
  signSessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST(req) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { currentPassword, newEmail, newPassword, newName } = await req.json();

    if (!currentPassword) {
      return NextResponse.json(
        { error: "Current password is required." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const adminUser = await db
      .collection("users")
      .findOne({ _id: new ObjectId(session.userId), role: "admin" });

    if (!adminUser) {
      return NextResponse.json({ error: "Admin account not found." }, { status: 404 });
    }

    const isValid = await verifyPassword(currentPassword, adminUser.passwordHash);
    if (!isValid) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 401 }
      );
    }

    const updateFields = {};
    const updatedEmail = newEmail?.trim().toLowerCase() || adminUser.email;
    const updatedName = newName?.trim() || adminUser.name;

    if (newEmail && updatedEmail !== adminUser.email) {
      const existing = await db
        .collection("users")
        .findOne({ email: updatedEmail });
      if (existing) {
        return NextResponse.json(
          { error: "That email is already used by another account." },
          { status: 409 }
        );
      }
      updateFields.email = updatedEmail;
    }

    if (newName && updatedName !== adminUser.name) {
      updateFields.name = updatedName;
    }

    if (newPassword) {
      if (newPassword.length < 6) {
        return NextResponse.json(
          { error: "New password must be at least 6 characters." },
          { status: 400 }
        );
      }
      updateFields.passwordHash = await hashPassword(newPassword);
    }

    if (Object.keys(updateFields).length === 0) {
      return NextResponse.json(
        { error: "Please enter a new email or new password to update." },
        { status: 400 }
      );
    }

    await db
      .collection("users")
      .updateOne({ _id: adminUser._id }, { $set: updateFields });

    const token = await signSessionToken({
      userId: adminUser._id.toString(),
      email: updatedEmail,
      name: updatedName,
      role: "admin",
      memberId: null,
    });

    const response = NextResponse.json({
      message: "Admin credentials updated successfully!",
      user: {
        email: updatedEmail,
        name: updatedName,
        role: "admin",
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
    console.error("Change admin credentials error:", err);
    return NextResponse.json(
      { error: "Failed to update admin credentials." },
      { status: 500 }
    );
  }
}
