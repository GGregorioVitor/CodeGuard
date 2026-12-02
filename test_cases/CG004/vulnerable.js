import { NextResponse } from "next/server";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const bio = searchParams.get("bio");
  const html = `<div>Perfil atualizado: ${bio}</div>`;
  return new NextResponse(html, { headers: { "Content-Type": "text/html" } });
}
