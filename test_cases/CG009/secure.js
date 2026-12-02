import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

export async function GET(request) {
  const token = request.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) {
    return NextResponse.json({ error: "Token ausente" }, { status: 401 });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
      issuer: "codeguard-example",
      audience: "codeguard-api",
    });
    return NextResponse.json({ userId: payload.sub });
  } catch {
    return NextResponse.json({ error: "Token inválido" }, { status: 401 });
  }
}
