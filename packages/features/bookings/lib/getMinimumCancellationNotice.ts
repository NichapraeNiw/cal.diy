import { EventTypeMetaDataSchema } from "@calcom/prisma/zod-utils";

export function getMinimumCancellationNotice(metadata: unknown): number | null {
  if (!metadata) return null;

  let value = metadata;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return null;
    }
  }

  const parsed = EventTypeMetaDataSchema.safeParse(value);
  if (!parsed.success) return null;

  const notice = parsed.data?.minimumCancellationNotice;
  return typeof notice === "number" && notice > 0 ? notice : null;
}
