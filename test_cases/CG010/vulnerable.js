import { NextResponse } from "next/server";
import { createSession } from "@/lib/auth";

export async function POST() {
  const sessionToken = await createSession();
  const response = NextResponse.json({ authenticated: true });
  response.cookies.set("session_token", sessionToken);
  return response;
}
