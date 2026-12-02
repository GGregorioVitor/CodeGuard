import { NextResponse } from "next/server";

export async function POST(request) {
  const { username } = await request.json();
  const valid = /^[a-zA-Z0-9]{1,32}$/.test(username);
  return NextResponse.json({ valid });
}
