import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";

export async function PATCH(request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const changes = await request.json();
  const updated = await db.user.update({
    where: { id: user.id },
    data: changes,
  });
  return NextResponse.json({ id: updated.id, name: updated.name, bio: updated.bio });
}
