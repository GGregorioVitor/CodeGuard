"use server";

import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function deletePost(postId) {
  const user = await getSessionUser();
  if (!user?.isAdmin) {
    throw new Error("Acesso negado");
  }
  await db.query("DELETE FROM posts WHERE id = $1", [postId]);
  revalidatePath("/admin/posts");
}
