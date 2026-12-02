import { NextResponse } from "next/server";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export async function POST(request) {
  const { text } = await request.json();
  const { stdout } = await execFileAsync("printf", ["%s", text]);
  return NextResponse.json({ output: stdout });
}
