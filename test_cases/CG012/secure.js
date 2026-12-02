import { NextResponse } from "next/server";

const FEEDS = new Map([
  ["news", "https://api.example.com/news"],
  ["status", "https://api.example.com/status"],
]);

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const feed = searchParams.get("feed");
  const target = FEEDS.get(feed);
  if (!target) {
    return NextResponse.json({ error: "Feed inválido" }, { status: 400 });
  }
  const response = await fetch(target, { redirect: "error" });
  const data = await response.json();
  return NextResponse.json(data);
}
