import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import pool from "@/db/db";
import { signSessionToken, setSessionCookie } from "@/lib/auth";

export async function POST(request) {
  try {
    const { email, password, username, role = "user" } = await request.json();

    if (!email || !password || !username) {
      return NextResponse.json(
        { error: "Email, password, and username are required." },
        { status: 400 }
      );
    }

    const existing = await pool.query("SELECT id FROM users WHERE email = $1", [
      email.toLowerCase().trim(),
    ]);
    if (existing.rows.length > 0) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const userRes = await client.query(
        `INSERT INTO users (email, password_hash, role)
         VALUES ($1, $2, $3)
         RETURNING id, email, role`,
        [email.toLowerCase().trim(), passwordHash, role === "stylist" ? "stylist" : "user"]
      );
      const user = userRes.rows[0];

      const profileRes = await client.query(
        `INSERT INTO profiles (user_id, username)
         VALUES ($1, $2)
         RETURNING id, username`,
        [user.id, username.trim()]
      );
      const profile = profileRes.rows[0];

      await client.query(
        `INSERT INTO wardrobes (profile_id, name)
         VALUES ($1, 'Main Wardrobe')`,
        [profile.id]
      );

      if (user.role === "stylist") {
        await client.query(
          `INSERT INTO stylists (user_id, profile_id)
           VALUES ($1, $2)`,
          [user.id, profile.id]
        );
      }

      await client.query("COMMIT");

      const token = await signSessionToken({
        userId: user.id,
        profileId: profile.id,
        email: user.email,
        role: user.role,
      });
      await setSessionCookie(token);

      return NextResponse.json({ user, profile }, { status: 201 });
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}