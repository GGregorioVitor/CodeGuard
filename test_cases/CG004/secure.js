import { NextResponse } from "next/server";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const bio = searchParams.get("bio");
  return NextResponse.json({ message: "Perfil atualizado", bio });
}
