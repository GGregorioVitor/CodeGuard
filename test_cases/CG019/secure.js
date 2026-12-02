import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(request) {
  const { email } = await request.json();
  if (typeof email !== "string") {
    return NextResponse.json({ error: "E-mail inválido" }, { status: 400 });
  }
  const user = await db.collection("users").findOne({ email });
  if (!user) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });
  return NextResponse.json({ id: user._id, name: user.name, bio: user.bio });
}
