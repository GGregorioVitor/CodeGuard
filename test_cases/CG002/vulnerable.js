import { NextResponse } from "next/server";

export async function POST(request) {
  const { expression } = await request.json();
  const result = eval(expression);
  return NextResponse.json({ result });
}
