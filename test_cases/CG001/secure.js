import { NextResponse } from "next/server";

const API_KEY = process.env.API_KEY;

export async function GET() {
  return NextResponse.json({ configured: Boolean(API_KEY) });
}
