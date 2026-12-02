import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";

const BASE_DIR = path.resolve("/srv/codeguard/documents");

export async function GET(request) {
  const filename = new URL(request.url).searchParams.get("filename");
  const filePath = path.resolve(BASE_DIR, filename);
  const relative = path.relative(BASE_DIR, filePath);
  if (
    relative === ".." ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative)
  ) {
    return NextResponse.json({ error: "Caminho inválido" }, { status: 400 });
  }
  const content = await readFile(filePath, "utf8");
  return new NextResponse(content);
}
