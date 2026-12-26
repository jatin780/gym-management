import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { getSession } from "@/lib/auth";

export async function PATCH(req) {
  try {
    const session = await getSession();
    if (!session || session.role !== "member" || !session.memberId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { age, weight, goal, joinReasons, customWorkoutDays, customDiet } =
      await req.json();

    const update = {};
    if (age !== undefined) update.age = age === "" ? null : Number(age);
    if (weight !== undefined) update.weight = weight === "" ? null : Number(weight);
    if (goal !== undefined) update.goal = goal;
    if (Array.isArray(joinReasons)) update.joinReasons = joinReasons;
    if (Array.isArray(customWorkoutDays)) update.customWorkoutDays = customWorkoutDays;
    if (customDiet !== undefined) update.customDiet = customDiet;

    const db = await getDb();
    await db
      .collection("members")
      .updateOne({ memberId: session.memberId }, { $set: update });

    const updated = await db
      .collection("members")
      .findOne({ memberId: session.memberId }, { projection: { _id: 0 } });

    return NextResponse.json({
      member: updated,
      message: "Profile & preferences saved!",
    });
  } catch (err) {
    console.error("Update member profile error:", err);
    return NextResponse.json(
      { error: "Failed to update profile." },
      { status: 500 }
    );
  }
}
