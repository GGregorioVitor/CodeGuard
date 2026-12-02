import { NextResponse } from "next/server";

function merge(target, source) {
  for (const [key, value] of Object.entries(source)) {
    if (value && typeof value === "object") {
      target[key] ??= {};
      merge(target[key], value);
    } else {
      target[key] = value;
    }
  }
  return target;
}

export async function PATCH(request) {
  const settings = await request.json();
  const merged = merge({}, settings);
  return NextResponse.json(merged);
}
