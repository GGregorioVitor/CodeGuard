import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";

const BASE_DIR = path.resolve("/srv/codeguard/documents");

export async function GET(request) {
  const filename = new URL(request.url).searchParams.get("filename");
  const content = await readFile(path.resolve(BASE_DIR, filename), "utf8");
  return new NextResponse(content);
}
