import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { ensureSeeded } from "@/lib/seed";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    await ensureSeeded();
    const db = await getDb();
    const routines = await db.collection("routines").find({}).toArray();
    return NextResponse.json(
      {
        workouts: routines
          .filter((r) => r.type === "workout")
          .map((r) => ({ ...r, _id: r._id.toString() })),
        diets: routines
          .filter((r) => r.type === "diet")
          .map((r) => ({ ...r, _id: r._id.toString() })),
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (err) {
    console.error("GET routines error:", err);
    return NextResponse.json({ error: "Failed to fetch routines." }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const db = await getDb();
    const res = await db.collection("routines").insertOne({
      ...body,
      createdAt: new Date(),
    });
    return NextResponse.json(
      { routine: { ...body, _id: res.insertedId.toString() } },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST routines error:", err);
    return NextResponse.json({ error: "Failed to add routine." }, { status: 500 });
  }
}
