import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";

export async function PUT(request, { params }) {
  const { id } = await params;
  const { bio } = await request.json();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  await db.query("UPDATE users SET bio = $1 WHERE id = $2", [bio, user.id]);
  return NextResponse.json({ updated: true });
}
