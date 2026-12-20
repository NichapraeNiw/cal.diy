"use client";

import type { ResolvedProfileTheme } from "@calcom/features/profile/lib/profileTheme";
import {
  getProfileHeadingFontFamily,
  getProfileSubheadingFontFamily,
  hexToRgba,
} from "@calcom/features/profile/lib/profileTheme";
import { formatPrice } from "@calcom/lib/currencyConversions";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import type { ServiceOption } from "@calcom/prisma/zod-utils";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

export type EventTypeWithServiceOptions = {
  id: number;
  title: string;
  slug: string;
  length: number;
  price?: number | null;
  currency?: string | null;
  descriptionAsSafeHTML?: string | null;
  metadata?: {
    serviceOptions?: ServiceOption[] | null;
  } | null;
};

function formatDuration(minutes: number) {
  if (!minutes) return "";
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours && mins) return `${hours} hr ${mins} min`;
  if (hours) return `${hours} hr`;
  return `${mins} min`;
}

function buildBookingHref({
  username,
  slug,
  query,
  optionId,
  optionName,
}: {
  username: string | null | undefined;
  slug: string;
  query: Record<string, string | string[]>;
  optionId: string;
  optionName: string;
}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (Array.isArray(value)) {
      value.forEach((entry) => params.append(key, entry));
    } else {
      params.append(key, value);
    }
  }
  params.set("option", optionId);
  if (!params.has("notes")) {
    params.set("notes", `Selected option: ${optionName}`);
  }
  return `/${username}/${slug}?${params.toString()}`;
}

export function EventOptionsDialog({
  eventType,
  theme,
  username,
  query,
  onClose,
}: {
  eventType: EventTypeWithServiceOptions;
  theme: ResolvedProfileTheme;
  username: string | null | undefined;
  query: Record<string, string | string[]>;
  onClose: () => void;
}) {
  const { t, i18n } = useLocale();
  const locale = i18n?.resolvedLanguage || "en";
  const dialogRef = useRef<HTMLDivElement>(null);
  const [selectedOptionKey, setSelectedOptionKey] = useState<string | null>(null);

  const options = useMemo(
    () =>
      (eventType.metadata?.serviceOptions ?? [])
        .filter((option) => option.name.trim().length > 0)
        .map((option, index) => ({
          ...option,
          key: option.id ?? `option-${index}`,
        })),
    [eventType.metadata?.serviceOptions]
  );

  useEffect(() => {
    dialogRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const selectedOption = options.find((option) => option.key === selectedOptionKey) ?? null;
  const borderColor = hexToRgba(theme.accent, 0.14);
  const mutedTextColor = hexToRgba(theme.text, 0.55);
  const accentSoft = hexToRgba(theme.accent, 0.1);

  const eventPrice = (eventType.price ?? 0) > 0 ? eventType.price! : null;
  const positiveOptionPrices = options
    .map((option) => option.price)
    .filter((price): price is number => typeof price === "number" && price > 0);
  const startingPrice =
    eventPrice ?? (positiveOptionPrices.length ? Math.min(...positiveOptionPrices) : null);
  const headerMeta = [
    startingPrice
      ? t("from_price", { price: formatPrice(startingPrice, eventType.currency ?? undefined, locale) })
      : null,
    formatDuration(eventType.length),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <button
        type="button"
        aria-label={t("close")}
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default bg-black/45 backdrop-blur-[2px]"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-options-title"
        tabIndex={-1}
        className="relative z-10 flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl shadow-2xl outline-none sm:max-h-[88dvh] sm:rounded-3xl"
        style={{
          backgroundColor: theme.card,
          color: theme.text,
          border: `1px solid ${borderColor}`,
        }}>
        <div className="flex items-center justify-between gap-3 px-5 pt-5 sm:px-6">
          <p
            className="min-w-0 truncate text-[11px] font-semibold uppercase tracking-[0.18em]"
            style={{ color: mutedTextColor, fontFamily: getProfileSubheadingFontFamily() }}>
            <button type="button" onClick={onClose} className="hover:underline">
              {t("all_services")}
            </button>
            <span className="mx-1.5">/</span>
            <span>{eventType.title}</span>
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("close")}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xl leading-none transition hover:opacity-70"
            style={{ backgroundColor: accentSoft, color: theme.accent }}>
            ×
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 pt-3 sm:px-6">
          <h2
            id="event-options-title"
            className="text-[26px] font-semibold leading-tight tracking-[0.04em]"
            style={{ fontFamily: getProfileHeadingFontFamily(theme.headingFont) }}>
            {eventType.title}
          </h2>
          {headerMeta && (
            <p className="mt-1.5 text-[13px] font-medium" style={{ color: mutedTextColor }}>
              {headerMeta}
            </p>
          )}
          {eventType.descriptionAsSafeHTML && (
            // biome-ignore lint/security/noDangerouslySetInnerHtml: Content is sanitized via markdownToSafeHTML
            <div
              className="profile-bio mt-3 text-[13px] leading-5 opacity-90 [&_a]:underline [&_li]:ml-4 [&_li]:list-disc [&_p]:my-1.5"
              dangerouslySetInnerHTML={{ __html: eventType.descriptionAsSafeHTML }}
            />
          )}

          <div className="mt-5">
            <h3 className="text-[14px] font-bold">{t("options")}</h3>
            <div role="radiogroup" aria-label={t("options")} className="mt-2.5 flex flex-col gap-2.5">
              {options.map((option) => {
                const selected = selectedOptionKey === option.key;
                const optionPrice = option.price ?? eventType.price ?? 0;
                const optionDuration = option.duration ?? eventType.length;
                const optionMeta = [
                  optionPrice > 0 ? formatPrice(optionPrice, eventType.currency ?? undefined, locale) : null,
                  formatDuration(optionDuration),
                ]
                  .filter(Boolean)
                  .join(" · ");
                return (
                  <button
                    key={option.key}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    data-testid="service-option"
                    onClick={() => setSelectedOptionKey(option.key)}
                    className="flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition"
                    style={{
                      borderColor: selected ? theme.accent : borderColor,
                      backgroundColor: selected ? accentSoft : theme.card,
                      boxShadow: selected ? `0 0 0 1px ${theme.accent}` : undefined,
                    }}>
                    <span className="min-w-0 flex-1">
                      <span
                        className="block text-[14px] font-semibold leading-5"
                        style={{ color: theme.text }}>
                        {option.name}
                      </span>
                      {optionMeta && (
                        <span
                          className="mt-0.5 block text-[12px] leading-4"
                          style={{ color: mutedTextColor }}>
                          {optionMeta}
                        </span>
                      )}
                    </span>
                    <span
                      aria-hidden="true"
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border"
                      style={{
                        borderColor: selected ? theme.accent : hexToRgba(theme.text, 0.25),
                        backgroundColor: selected ? theme.accent : "transparent",
                      }}>
                      {selected && (
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: theme.card }} />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="border-t px-5 py-4 sm:px-6" style={{ borderColor }}>
          {selectedOption ? (
            <Link
              href={buildBookingHref({
                username,
                slug: eventType.slug,
                query,
                optionId: selectedOption.key,
                optionName: selectedOption.name,
              })}
              prefetch={false}
              onClick={onClose}
              data-testid="service-option-continue"
              className="flex h-11 w-full items-center justify-center rounded-xl text-[15px] font-bold transition hover:opacity-90"
              style={{ backgroundColor: theme.accent, color: theme.card }}>
              {t("continue")}
            </Link>
          ) : (
            <button
              type="button"
              disabled
              data-testid="service-option-continue"
              className="flex h-11 w-full cursor-not-allowed items-center justify-center rounded-xl text-[15px] font-bold opacity-40"
              style={{ backgroundColor: theme.accent, color: theme.card }}>
              {t("continue")}
            </button>
          )}
          {!selectedOption && (
            <p className="mt-2 text-center text-[12px]" style={{ color: mutedTextColor }}>
              {t("select_option_to_continue")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default EventOptionsDialog;
