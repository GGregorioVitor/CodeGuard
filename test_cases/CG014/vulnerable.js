import { NextResponse } from "next/server";

export async function GET(request) {
  const destination = new URL(request.url).searchParams.get("next");
  return NextResponse.redirect(new URL(destination));
}
