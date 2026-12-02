import { NextResponse } from "next/server";
import { writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";

const MAX_FILE_SIZE = 1_000_000;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export async function POST(request) {
  const formData = await request.formData();
  const file = formData.get("file");
  if (!file || typeof file === "string") {
    return NextResponse.json({ error: "Arquivo ausente" }, { status: 400 });
  }
  if (file.size > MAX_FILE_SIZE || file.type !== "image/png") {
    return NextResponse.json({ error: "Arquivo inválido" }, { status: 400 });
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.length < 8 || !bytes.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return NextResponse.json({ error: "Conteúdo inválido" }, { status: 400 });
  }
  const filename = `${randomUUID()}.png`;
  await writeFile(path.join("/srv", "codeguard", "uploads", filename), bytes, { flag: "wx" });
  return NextResponse.json({ uploaded: true });
}
