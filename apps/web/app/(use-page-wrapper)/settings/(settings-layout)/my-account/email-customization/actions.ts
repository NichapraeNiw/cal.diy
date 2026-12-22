"use server";

import { revalidatePath } from "next/cache";

export async function revalidateSettingsEmailCustomization() {
  revalidatePath("/settings/my-account/email-customization");
}
