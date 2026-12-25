export type EmailTemplateData = {
  serviceTitle?: string;
  subcategoryName?: string;
  price?: number;
  currency?: string;
};

/**
 * Extracts display data for customizable email receipts from booking metadata
 * and the event type price/currency.
 */
export function getEmailTemplateData({
  metadata,
  eventPrice,
  currency,
  eventTitle,
}: {
  metadata?: unknown;
  eventPrice?: number | null;
  currency?: string | null;
  eventTitle?: string | null;
}): EmailTemplateData {
  const meta =
    metadata && typeof metadata === "object" && !Array.isArray(metadata)
      ? (metadata as Record<string, unknown>)
      : {};

  const metaEventTitle =
    typeof meta.eventTitle === "string" && meta.eventTitle.trim() ? meta.eventTitle.trim() : undefined;
  const serviceTitle =
    typeof eventTitle === "string" && eventTitle.trim() ? eventTitle.trim() : metaEventTitle;

  const subcategoryName =
    typeof meta.serviceOptionName === "string" && meta.serviceOptionName.trim()
      ? meta.serviceOptionName
      : undefined;

  const rawOptionPrice = meta.serviceOptionPrice;
  const parsedOptionPrice =
    typeof rawOptionPrice === "number"
      ? rawOptionPrice
      : typeof rawOptionPrice === "string"
        ? Number(rawOptionPrice)
        : Number.NaN;

  const price =
    Number.isFinite(parsedOptionPrice) && parsedOptionPrice > 0
      ? parsedOptionPrice
      : typeof eventPrice === "number" && eventPrice > 0
        ? eventPrice
        : undefined;

  return {
    serviceTitle,
    subcategoryName,
    price,
    currency: currency ?? undefined,
  };
}
