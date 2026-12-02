import { NextResponse } from "next/server";

const DESTINATIONS = new Map([
  ["profile", "/profile"],
  ["dashboard", "/dashboard"],
]);

export async function GET(request) {
  const destination = DESTINATIONS.get(
    new URL(request.url).searchParams.get("destination"),
  );
  if (!destination) {
    return NextResponse.json({ error: "Destino inválido" }, { status: 400 });
  }
  return NextResponse.redirect(new URL(destination, request.url));
}
