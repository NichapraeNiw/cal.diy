import type { ServiceOption } from "@calcom/prisma/zod-utils";

export type ConfiguredServiceOption = ServiceOption & { key: string };

export function getConfiguredServiceOptions(
  options: ServiceOption[] | null | undefined
): ConfiguredServiceOption[] {
  return (options ?? [])
    .filter((option) => option.name.trim().length > 0)
    .map((option, index) => ({
      ...option,
      key: option.id ?? `option-${index}`,
    }));
}

export function getServiceOptionByKey(
  options: ServiceOption[] | null | undefined,
  optionKey: string | null | undefined
): ConfiguredServiceOption | null {
  if (!optionKey) return null;
  return getConfiguredServiceOptions(options).find((option) => option.key === optionKey) ?? null;
}

export function getServiceOptionPrice(
  option: Pick<ServiceOption, "price"> | null | undefined,
  fallbackPrice?: number | null
): number | null {
  const price = option?.price ?? fallbackPrice ?? 0;
  return typeof price === "number" && price > 0 ? price : null;
}

export function getServiceOptionDuration(
  option: Pick<ServiceOption, "duration"> | null | undefined
): number | null {
  return typeof option?.duration === "number" && option.duration > 0 ? option.duration : null;
}

export function formatServiceDuration(minutes: number | null | undefined): string {
  if (!minutes || minutes <= 0) return "";
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours && mins) return `${hours} hr ${mins} min`;
  if (hours) return `${hours} hr`;
  return `${mins} min`;
}
