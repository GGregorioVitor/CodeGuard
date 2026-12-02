import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const username = searchParams.get("username");
  const result = await db.query("SELECT id, username FROM users WHERE username = $1", [username]);
  return NextResponse.json(result.rows);
}
