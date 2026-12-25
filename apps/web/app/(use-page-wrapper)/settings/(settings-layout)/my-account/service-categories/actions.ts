"use server";

import { revalidatePath } from "next/cache";

export async function revalidateSettingsServiceCategories() {
  revalidatePath("/settings/my-account/service-categories");
}
