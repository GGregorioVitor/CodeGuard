import { NextResponse } from "next/server";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const url = searchParams.get("url");
  const response = await fetch(url);
  const data = await response.json();
  return NextResponse.json(data);
}
