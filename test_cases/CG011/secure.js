import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const result = await db.query("SELECT id, username FROM users");
    return NextResponse.json(result.rows);
  } catch (error) {
    console.error("Falha ao consultar usuários", error);
    return NextResponse.json({ error: "Erro interno" }, { status: 500 });
  }
}
