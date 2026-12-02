import { NextResponse } from "next/server";
import { exec } from "node:child_process";
import { promisify } from "node:util";

const execAsync = promisify(exec);

export async function POST(request) {
  const { text } = await request.json();
  const { stdout } = await execAsync(`printf "%s" "${text}"`);
  return NextResponse.json({ output: stdout });
}
