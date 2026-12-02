import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

const ALLOWED_ORIGINS = new Set(["https://app.example.com"]);

export async function GET(request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const response = NextResponse.json({ email: user.email });
  const origin = request.headers.get("origin");
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Access-Control-Allow-Credentials", "true");
  }
  response.headers.set("Vary", "Origin");
  return response;
}
