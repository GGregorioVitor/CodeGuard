import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";

export async function GET(request) {
  const token = request.headers.get("authorization")?.replace("Bearer ", "");
  const payload = jwt.decode(token);
  return NextResponse.json({ userId: payload.sub });
}
