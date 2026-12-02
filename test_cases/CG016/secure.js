import { NextResponse } from "next/server";

function merge(target, source) {
  const blockedKeys = new Set(["__proto__", "prototype", "constructor"]);
  for (const [key, value] of Object.entries(source)) {
    if (blockedKeys.has(key)) {
      throw new Error("Chave de configuração inválida");
    }
    if (value && typeof value === "object") {
      target[key] ??= Object.create(null);
      merge(target[key], value);
    } else {
      target[key] = value;
    }
  }
  return target;
}

export async function PATCH(request) {
  const settings = await request.json();
  const merged = merge(Object.create(null), settings);
  return NextResponse.json(merged);
}
