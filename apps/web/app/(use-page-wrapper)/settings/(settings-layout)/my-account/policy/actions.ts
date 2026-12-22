"use server";

import { revalidatePath } from "next/cache";

export async function revalidateSettingsPolicy() {
  revalidatePath("/settings/my-account/policy");
}
