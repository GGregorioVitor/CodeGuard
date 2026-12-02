"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function deletePost(postId) {
  await db.query("DELETE FROM posts WHERE id = $1", [postId]);
  revalidatePath("/admin/posts");
}
