import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { ensureSeeded } from "@/lib/seed";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    await ensureSeeded();
    const db = await getDb();
    const info = await db.collection("gym_info").findOne({ _id: "main" });
    return NextResponse.json(
      { gymInfo: info },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (err) {
    console.error("GET gym-info error:", err);
    return NextResponse.json({ error: "Failed to load gym info." }, { status: 500 });
  }
}

export async function PUT(req) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const db = await getDb();

    const updateFields = {
      name: body.name,
      tagline: body.tagline,
      logoText: body.logoText,
      logoIcon: body.logoIcon || "Dumbbell",
      logoUrl: body.logoUrl || "",
      intro: body.intro,
      description: body.description,
      owner: body.owner,
      contact: body.contact,
      videoUrl: body.videoUrl || "",
      updatedAt: new Date(),
    };

    await db
      .collection("gym_info")
      .updateOne({ _id: "main" }, { $set: updateFields }, { upsert: true });

    const updated = await db.collection("gym_info").findOne({ _id: "main" });
    return NextResponse.json({ gymInfo: updated });
  } catch (err) {
    console.error("PUT gym-info error:", err);
    return NextResponse.json({ error: "Failed to update gym info." }, { status: 500 });
  }
}
