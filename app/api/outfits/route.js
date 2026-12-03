import { NextResponse } from "next/server";
import { query } from "@/db/db";
import { getCurrentSession } from "@/lib/auth";

export async function GET() {
  const session = await getCurrentSession();
  if (!session?.profileId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const res = await query(
    "SELECT * FROM outfits WHERE profile_id = $1 ORDER BY created_at DESC",
    [session.profileId]
  );

  return NextResponse.json({ outfits: res.rows });
}

export async function POST(request) {
  const session = await getCurrentSession();
  if (!session?.profileId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name, item_ids = [], clothing_status = "ready" } = await request.json();

  if (!name) {
    return NextResponse.json({ error: "Outfit name is required." }, { status: 400 });
  }

  const res = await query(
    `INSERT INTO outfits (profile_id, name, item_ids, clothing_status)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [session.profileId, name, item_ids, clothing_status]
  );

  return NextResponse.json({ outfit: res.rows[0] }, { status: 201 });
}

export async function DELETE(request) {
  const session = await getCurrentSession();
  if (!session?.profileId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Outfit ID is required." }, { status: 400 });
  }

  await query(
    "DELETE FROM outfits WHERE id = $1 AND profile_id = $2",
    [id, session.profileId]
  );

  return NextResponse.json({ ok: true });
}