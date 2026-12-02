import { NextResponse } from "next/server";

export async function POST(request) {
  const { payload } = await request.json();
  const result = JSON.parse(payload);
  return NextResponse.json({ result });
}
