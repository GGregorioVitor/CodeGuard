import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { sendResetEmail } from "@/lib/mail";

export async function POST(request) {
  const { email } = await request.json();
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
  await db.query(
    "INSERT INTO password_resets (email, token_hash, expires_at) VALUES ($1, $2, $3)",
    [email, tokenHash, expiresAt],
  );
  await sendResetEmail(email, token);
  return NextResponse.json({ message: "Se a conta existir, as instruções serão enviadas" });
}
