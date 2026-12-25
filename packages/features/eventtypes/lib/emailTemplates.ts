import type { EmailTemplate, EmailTemplates } from "@calcom/prisma/zod-utils";
import { userMetadata as userMetadataSchema } from "@calcom/prisma/zod-utils";

export type EmailTemplateKind = "confirmation" | "request" | "reschedule" | "cancellation";

export type ResolvedEmailTemplateDetails = {
  showEventTitle: boolean;
  showSubcategory: boolean;
  showClient: boolean;
  showDateTime: boolean;
  showPrice: boolean;
  showLocation: boolean;
  showDescription: boolean;
  showWho: boolean;
};

export type ResolvedEmailTemplate = {
  title?: string;
  subtitle?: string;
  body?: string;
  details: ResolvedEmailTemplateDetails;
};

export const DEFAULT_EMAIL_TEMPLATE_DETAILS: ResolvedEmailTemplateDetails = {
  showEventTitle: true,
  showSubcategory: true,
  showClient: true,
  showDateTime: true,
  showPrice: true,
  showLocation: false,
  showDescription: false,
  showWho: false,
};

function cleanText(value?: string | null) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export function resolveEmailTemplate(template?: EmailTemplate | null): ResolvedEmailTemplate | undefined {
  if (!template) return undefined;

  const title = cleanText(template.title) ?? cleanText(template.subject);
  const subtitle = cleanText(template.subtitle);
  const body = cleanText(template.body);

  const nestedDetails = template.details;
  const details: ResolvedEmailTemplateDetails = {
    showEventTitle:
      nestedDetails?.showEventTitle ??
      template.showEventTitle ??
      template.showTitle ??
      DEFAULT_EMAIL_TEMPLATE_DETAILS.showEventTitle,
    showSubcategory:
      nestedDetails?.showSubcategory ??
      template.showSubcategory ??
      DEFAULT_EMAIL_TEMPLATE_DETAILS.showSubcategory,
    showClient:
      nestedDetails?.showClient ?? template.showClient ?? DEFAULT_EMAIL_TEMPLATE_DETAILS.showClient,
    showDateTime:
      nestedDetails?.showDateTime ?? template.showDateTime ?? DEFAULT_EMAIL_TEMPLATE_DETAILS.showDateTime,
    showPrice: nestedDetails?.showPrice ?? template.showPrice ?? DEFAULT_EMAIL_TEMPLATE_DETAILS.showPrice,
    showLocation:
      nestedDetails?.showLocation ?? template.showLocation ?? DEFAULT_EMAIL_TEMPLATE_DETAILS.showLocation,
    showDescription:
      nestedDetails?.showDescription ??
      template.showDescription ??
      DEFAULT_EMAIL_TEMPLATE_DETAILS.showDescription,
    showWho: nestedDetails?.showWho ?? template.showWho ?? DEFAULT_EMAIL_TEMPLATE_DETAILS.showWho,
  };

  const hasDetailsOverride =
    (nestedDetails != null && Object.values(nestedDetails).some((value) => value !== undefined)) ||
    [
      template.showEventTitle,
      template.showTitle,
      template.showSubcategory,
      template.showClient,
      template.showDateTime,
      template.showPrice,
      template.showLocation,
      template.showDescription,
      template.showWho,
    ].some((value) => value !== undefined);

  if (!title && !subtitle && !body && !hasDetailsOverride) return undefined;

  return { title, subtitle, body, details };
}

export function getEmailTemplateForKind(
  metadata: { emailTemplates?: EmailTemplates | null } | null | undefined,
  kind: EmailTemplateKind
): ResolvedEmailTemplate | undefined {
  return resolveEmailTemplate(metadata?.emailTemplates?.[kind]);
}

export function getOwnerEmailTemplates(ownerMetadata: unknown): EmailTemplates | undefined {
  const parsed = userMetadataSchema.safeParse(ownerMetadata);
  return parsed.success ? parsed.data?.emailTemplates : undefined;
}

/**
 * Resolves the receipt template. Profile-level templates take precedence over
 * legacy per-event templates.
 */
export function getReceiptEmailTemplate({
  ownerMetadata,
  eventTypeMetadata,
  kind,
}: {
  ownerMetadata?: unknown;
  eventTypeMetadata?: { emailTemplates?: EmailTemplates | null } | null;
  kind: EmailTemplateKind;
}): ResolvedEmailTemplate | undefined {
  const template =
    getEmailTemplateForKind({ emailTemplates: getOwnerEmailTemplates(ownerMetadata) }, kind) ??
    getEmailTemplateForKind(eventTypeMetadata, kind);

  if (!template) return undefined;

  // Location is only relevant once the booking is confirmed (confirmation/reschedule),
  // not while awaiting approval or after cancellation.
  return {
    ...template,
    details: {
      ...template.details,
      showLocation: kind === "confirmation" || kind === "reschedule",
    },
  };
}
