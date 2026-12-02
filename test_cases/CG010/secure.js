import { NextResponse } from "next/server";
import { createSession } from "@/lib/auth";

export async function POST() {
  const sessionToken = await createSession();
  const response = NextResponse.json({ authenticated: true });
  response.cookies.set("__Host-session_token", sessionToken, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60,
  });
  return response;
}
