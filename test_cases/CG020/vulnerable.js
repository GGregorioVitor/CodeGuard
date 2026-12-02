import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export async function GET(request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const response = NextResponse.json({ email: user.email });
  response.headers.set("Access-Control-Allow-Origin", request.headers.get("origin"));
  response.headers.set("Access-Control-Allow-Credentials", "true");
  return response;
}
