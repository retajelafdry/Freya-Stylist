import { NextResponse } from "next/server";
import { query } from "@/db/db";
import { getCurrentSession } from "@/lib/auth";

export async function GET() {
  const session = await getCurrentSession();
  if (!session?.profileId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const res = await query(
    `SELECT i.*
     FROM items i
     JOIN wardrobes w ON w.id = i.wardrobe_id
     WHERE w.profile_id = $1
     ORDER BY i.created_at DESC`,
    [session.profileId]
  );

  return NextResponse.json({ items: res.rows });
}

export async function POST(request) {
  const session = await getCurrentSession();
  if (!session?.profileId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const {
    name,
    category,
    color,
    brand,
    image_url,
    tags = [],
    laundry_status = "clean",
  } = await request.json();

  if (!name) {
    return NextResponse.json({ error: "Item name is required." }, { status: 400 });
  }

  const wardrobeRes = await query(
    "SELECT id FROM wardrobes WHERE profile_id = $1 ORDER BY created_at ASC LIMIT 1",
    [session.profileId]
  );

  if (wardrobeRes.rows.length === 0) {
    return NextResponse.json({ error: "Wardrobe not found." }, { status: 404 });
  }

  const insertRes = await query(
    `INSERT INTO items (wardrobe_id, name, category, color, brand, image_url, tags, laundry_status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [
      wardrobeRes.rows[0].id,
      name,
      category || null,
      color || null,
      brand || null,
      image_url || null,
      tags,
      laundry_status,
    ]
  );

  return NextResponse.json({ item: insertRes.rows[0] }, { status: 201 });
}

export async function PATCH(request) {
  const session = await getCurrentSession();
  if (!session?.profileId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, laundry_status } = await request.json();
  if (!id || !["clean", "laundry"].includes(laundry_status)) {
    return NextResponse.json(
      { error: "Valid item ID and laundry_status are required." },
      { status: 400 }
    );
  }

  const res = await query(
    `UPDATE items i
     SET laundry_status = $1
     FROM wardrobes w
     WHERE i.wardrobe_id = w.id
       AND i.id = $2
       AND w.profile_id = $3
     RETURNING i.*`,
    [laundry_status, id, session.profileId]
  );

  if (res.rows.length === 0) {
    return NextResponse.json({ error: "Item not found." }, { status: 404 });
  }

  return NextResponse.json({ item: res.rows[0] });
}

export async function DELETE(request) {
  const session = await getCurrentSession();
  if (!session?.profileId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Item ID is required." }, { status: 400 });
  }

  await query(
    `DELETE FROM items i
     USING wardrobes w
     WHERE i.wardrobe_id = w.id
       AND i.id = $1
       AND w.profile_id = $2`,
    [id, session.profileId]
  );

  return NextResponse.json({ ok: true });
}