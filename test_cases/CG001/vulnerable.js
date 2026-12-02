import { NextResponse } from "next/server";

const API_KEY = "codeguard-test-only-api-key";

export async function GET() {
  return NextResponse.json({ configured: Boolean(API_KEY) });
}
