import { NextResponse } from "next/server";
import { writeFile } from "node:fs/promises";
import path from "node:path";

export async function POST(request) {
  const formData = await request.formData();
  const file = formData.get("file");
  const bytes = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(process.cwd(), "public", "uploads", file.name), bytes);
  return NextResponse.json({ uploaded: true });
}
