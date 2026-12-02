import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const result = await db.query("SELECT id, username FROM users");
    return NextResponse.json(result.rows);
  } catch (error) {
    return NextResponse.json({ error: error.stack }, { status: 500 });
  }
}
