"use client";

import {
  sdkActionManager,
  useEmbedNonStylesConfig,
  useEmbedStyles,
  useIsEmbed,
} from "@calcom/embed-core/embed-iframe";
import { formatServiceDuration } from "@calcom/features/eventtypes/lib/serviceOptions";
import type { ResolvedProfileTheme } from "@calcom/features/profile/lib/profileTheme";
import {
  getProfileHeadingFontFamily,
  getProfileSubheadingFontFamily,
  hexToRgba,
  resolveProfileTheme,
} from "@calcom/features/profile/lib/profileTheme";
import { formatPrice } from "@calcom/lib/currencyConversions";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import { useRouterQuery } from "@calcom/lib/hooks/useRouterQuery";
import useTheme from "@calcom/lib/hooks/useTheme";
import { Icon } from "@calcom/ui/components/icon";
import { OrgBanner } from "@calcom/ui/components/organization-banner";
import { UnpublishedEntity } from "@calcom/ui/components/unpublished-entity";
import EmptyPage from "@calcom/web/modules/event-types/components/EmptyPage";
import EventOptionsDialog from "@calcom/web/modules/users/components/EventOptionsDialog";
import type { getServerSideProps } from "@server/lib/[user]/getServerSideProps";
import classNames from "classnames";
import type { InferGetServerSidePropsType } from "next";
import Link from "next/link";
import type { MouseEvent } from "react";
import { useEffect, useState } from "react";
import { Toaster } from "sonner";

export type PageProps = InferGetServerSidePropsType<typeof getServerSideProps>;
type ProfileEventType = PageProps["eventTypes"][number];

function PolicyDialog({
  html,
  theme,
  onClose,
}: {
  html: string;
  theme: ResolvedProfileTheme;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const borderColor = hexToRgba(theme.accent, 0.14);
  const mutedTextColor = hexToRgba(theme.text, 0.55);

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
        role="dialog"
        aria-modal="true"
        aria-labelledby="policy-dialog-title"
        className="relative z-10 flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl shadow-2xl sm:rounded-3xl"
        style={{
          backgroundColor: theme.card,
          color: theme.text,
          border: `1px solid ${borderColor}`,
        }}>
        <div
          className="flex items-center justify-between gap-3 border-b px-5 py-4 sm:px-6"
          style={{ borderColor }}>
          <div>
            <h2
              id="policy-dialog-title"
              className="text-[22px] font-semibold leading-tight tracking-[0.04em]"
              style={{ fontFamily: getProfileHeadingFontFamily(theme.headingFont) }}>
              {t("policy")}
            </h2>
            <p className="mt-0.5 text-[12px]" style={{ color: mutedTextColor }}>
              {t("policy_modal_subtitle")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("close")}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xl leading-none transition hover:opacity-70"
            style={{ backgroundColor: hexToRgba(theme.accent, 0.1), color: theme.accent }}>
            ×
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {html ? (
            // biome-ignore lint/security/noDangerouslySetInnerHtml: Content is sanitized via markdownToSafeHTML
            <div
              className="profile-bio text-[14px] leading-6 [&_a]:underline [&_h1]:mb-2 [&_h1]:text-xl [&_h1]:font-semibold [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_ol_li]:list-decimal [&_p]:my-2"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ) : (
            <p className="text-[14px]" style={{ color: mutedTextColor }}>
              {t("policy_not_set")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function UserPage(props: PageProps) {
  const { users, profile, profileTheme, eventTypes, entity, bookingPolicyHtml, serviceCategories } = props;
  const theme = profileTheme ?? resolveProfileTheme();
  const { t, i18n } = useLocale();
  const [activeOptionsEventType, setActiveOptionsEventType] = useState<ProfileEventType | null>(null);
  const [isPolicyDialogOpen, setIsPolicyDialogOpen] = useState(false);

  const hasServiceOptions = (type: ProfileEventType) =>
    (type.metadata?.serviceOptions ?? []).some((option) => option.name.trim().length > 0);

  const handleEventTypeClick = (event: MouseEvent<HTMLAnchorElement>, type: ProfileEventType) => {
    void sdkActionManager?.fire("eventTypeSelected", {
      eventType: type,
    });
    if (!hasServiceOptions(type)) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    event.preventDefault();
    setActiveOptionsEventType(type);
  };

  const [user] = users; //To be used when we only have a single user, not dynamic group
  useTheme(profile.theme);

  const isBioEmpty = !user.bio || !user.bio.replace("<p><br></p>", "").length;

  const isEmbed = useIsEmbed(props.isEmbed);
  const eventTypeListItemEmbedStyles = useEmbedStyles("eventTypeListItem");
  const shouldAlignCentrallyInEmbed = useEmbedNonStylesConfig("align") !== "left";
  const shouldAlignCentrally = !isEmbed || shouldAlignCentrallyInEmbed;
  const layout = isEmbed ? "list" : theme.layout;
  const locale = i18n?.resolvedLanguage || "en";
  const borderColor = hexToRgba(theme.accent, 0.14);
  const mutedTextColor = hexToRgba(theme.text, 0.55);
  const accentSoft = hexToRgba(theme.accent, 0.1);
  const {
    // So it doesn't display in the Link (and make tests fail)
    user: _user,
    orgSlug: _orgSlug,
    redirect: _redirect,
    ...query
  } = useRouterQuery();

  if (entity.considerUnpublished) {
    return (
      <div className="flex h-full min-h-[calc(100dvh)] items-center justify-center">
        <UnpublishedEntity {...entity} />
      </div>
    );
  }

  const isEventListEmpty = eventTypes.length === 0;
  const isOrg = !!user?.profile?.organization;
  const serviceGroups = (() => {
    const knownCategories = new Map(serviceCategories.map((category) => [category.id, category]));
    const groups: {
      id: string;
      name: string;
      description?: string;
      icon?: string;
      eventTypes: ProfileEventType[];
    }[] = [];
    const groupMap = new Map<string, (typeof groups)[number]>();
    let hasCategorizedGroup = false;

    // Iterate in the event-types order so category sections and their services follow the admin order.
    for (const type of eventTypes) {
      const categoryId = type.metadata?.serviceCategoryId;
      const matchedCategory = categoryId ? knownCategories.get(categoryId) : undefined;
      const key = matchedCategory ? matchedCategory.id : "__uncategorized__";
      let group = groupMap.get(key);
      if (!group) {
        if (matchedCategory) {
          group = { ...matchedCategory, eventTypes: [] };
          hasCategorizedGroup = true;
        } else {
          group = {
            id: "__uncategorized__",
            name: "",
            description: "",
            icon: "📅",
            eventTypes: [],
          };
        }
        groupMap.set(key, group);
        groups.push(group);
      }
      group.eventTypes.push(type);
    }

    const uncategorizedGroup = groupMap.get("__uncategorized__");
    if (uncategorizedGroup) {
      if (hasCategorizedGroup) {
        uncategorizedGroup.name = t("other_services");
        uncategorizedGroup.description = t("other_services_description");
      } else {
        uncategorizedGroup.name = t("profile_services");
        uncategorizedGroup.description = t("profile_services_description");
      }
    }
    return groups;
  })();

  return (
    <div
      className="min-h-[100dvh] w-full pb-16"
      style={{ backgroundColor: theme.background, color: theme.text }}>
      <header
        className="sticky top-0 z-30 border-b backdrop-blur"
        style={{ backgroundColor: hexToRgba(theme.card, 0.95), borderColor }}>
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-3">
          <span
            className="truncate text-[18px] font-semibold leading-none tracking-[0.1em] uppercase"
            style={{
              color: theme.accent,
              fontFamily: getProfileHeadingFontFamily(theme.headingFont),
            }}>
            {profile.name}
          </span>
          {!isEventListEmpty && (
            <a
              href="#events"
              className="shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-[13px] font-bold transition hover:opacity-90"
              style={{ backgroundColor: theme.accent, color: theme.card }}>
              {t("book_now")}
            </a>
          )}
        </div>
      </header>

      <div
        className={classNames(
          "mx-auto w-full px-4 py-6 sm:px-5 sm:py-8",
          shouldAlignCentrally ? "" : "mx-0",
          isEmbed ? "max-w-3xl" : "max-w-5xl"
        )}>
        <main>
          <section
            className="rounded-2xl px-6 pb-6 pt-8 text-center shadow-sm sm:rounded-3xl sm:px-10 sm:py-10"
            style={{ backgroundColor: theme.hero, color: theme.accent }}>
            {isOrg && user.profile.organization?.bannerUrl && (
              <OrgBanner
                alt={user.profile.organization.name ?? "Organization banner"}
                imageSrc={user.profile.organization.bannerUrl}
                className="mb-6 w-full rounded-xl object-cover"
              />
            )}
            {user.avatarUrl && (
              <div
                className="mx-auto mb-4 h-20 w-20 overflow-hidden rounded-full border-4 shadow-sm"
                style={{ borderColor: hexToRgba(theme.card, 0.7) }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {/* biome-ignore lint/performance/noImgElement: Profile theme avatar */}
                <img src={user.avatarUrl} alt={profile.name} className="h-full w-full object-cover" />
              </div>
            )}
            <h1
              className="break-words pl-[0.12em] text-[26px] font-semibold leading-tight tracking-[0.12em] uppercase sm:text-[30px]"
              style={{ fontFamily: getProfileHeadingFontFamily(theme.headingFont) }}
              data-testid="name-title">
              {profile.name}
              {(user.verified || isOrg) && (
                <Icon name="badge-check" className="mx-1 -mt-1 inline h-5 w-5 fill-current" />
              )}
            </h1>
            <div className="mx-auto my-3 h-px w-10 opacity-40" style={{ backgroundColor: theme.accent }} />
            {profile.username && (
              <p
                className="pl-[0.5em] text-[10px] font-medium uppercase tracking-[0.5em] opacity-80"
                style={{ fontFamily: getProfileSubheadingFontFamily() }}>
                @{profile.username}
              </p>
            )}
            {!isBioEmpty && (
              // biome-ignore lint/security/noDangerouslySetInnerHtml: Content is sanitized via safeBio
              <div
                className="profile-bio mx-auto mt-5 max-w-md text-[13px] leading-[19px] opacity-90 [&_a]:underline [&_p]:my-1"
                dangerouslySetInnerHTML={{ __html: props.safeBio }}
              />
            )}
            <div className="mx-auto mt-6 grid max-w-sm gap-2.5">
              <button
                type="button"
                onClick={() => setIsPolicyDialogOpen(true)}
                data-testid="view-policy-button"
                className="flex h-11 w-full items-center justify-center rounded-xl text-[15px] font-bold transition hover:opacity-90"
                style={{ backgroundColor: theme.accent, color: theme.card }}>
                {t("view_the_policy")}
              </button>
            </div>
          </section>

          {isEventListEmpty ? (
            <div className="mt-4 rounded-2xl border p-6" style={{ backgroundColor: theme.card, borderColor }}>
              <EmptyPage name={profile.name || "User"} />
            </div>
          ) : (
            <div id="events" className="mt-4 scroll-mt-20 space-y-4" data-testid="event-types">
              {serviceGroups.map((group) => (
                <section
                  key={group.id}
                  data-testid="service-category-section"
                  className="rounded-2xl border p-4 shadow-sm sm:p-6"
                  style={{ backgroundColor: theme.card, borderColor }}>
                  <div className="mb-4 flex items-center gap-3">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[20px]"
                      style={{ backgroundColor: accentSoft }}>
                      {group.icon || "📅"}
                    </div>
                    <div>
                      <h2 className="text-[19px] font-bold leading-[26px]" style={{ color: theme.text }}>
                        {group.name}
                      </h2>
                      {group.description ? (
                        <p className="text-[13px] leading-5" style={{ color: mutedTextColor }}>
                          {group.description}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  {layout === "grid" ? (
                    <div className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
                      {group.eventTypes.map((type) => {
                        const price =
                          (type.price ?? 0) > 0
                            ? formatPrice(type.price, type.currency ?? undefined, locale)
                            : null;
                        const meta = [
                          price ? t("from_price", { price }) : null,
                          formatServiceDuration(type.length),
                        ]
                          .filter(Boolean)
                          .join(" · ");
                        return (
                          <Link
                            key={type.id}
                            prefetch={false}
                            href={{
                              pathname: `/${user.profile.username}/${type.slug}`,
                              query,
                            }}
                            passHref
                            onClick={(event) => handleEventTypeClick(event, type)}
                            aria-haspopup={hasServiceOptions(type) ? "dialog" : undefined}
                            className="group flex flex-col justify-start text-left"
                            data-testid="event-type-link">
                            {type.eventTypeImageUrl ? (
                              <div
                                className="aspect-[4/5] w-full overflow-hidden rounded-xl"
                                style={{ backgroundColor: accentSoft }}>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                {/* biome-ignore lint/performance/noImgElement: Event image is served from a local API route */}
                                <img
                                  src={type.eventTypeImageUrl}
                                  alt={type.title}
                                  loading="lazy"
                                  className="h-full w-full object-cover transition group-hover:opacity-90"
                                />
                              </div>
                            ) : (
                              <div
                                className="flex aspect-[4/5] w-full items-center justify-center rounded-xl"
                                style={{ backgroundColor: accentSoft, color: theme.accent }}>
                                <Icon name="calendar" className="h-10 w-10 opacity-40" />
                              </div>
                            )}
                            <div
                              className="mt-2.5 text-[17px] font-bold leading-6"
                              style={{ color: theme.text }}>
                              {type.title}
                            </div>
                            <div className="mt-0.5 text-[13px] leading-5" style={{ color: mutedTextColor }}>
                              {meta}
                            </div>
                            {type.descriptionAsSafeHTML && (
                              // biome-ignore lint/security/noDangerouslySetInnerHtml: Content is sanitized via markdownToSafeHTML
                              <div
                                className="mt-1 line-clamp-2 text-[13px] leading-5 [&>*:not(:first-child)]:hidden [&_p]:m-0"
                                style={{ color: mutedTextColor }}
                                dangerouslySetInnerHTML={{ __html: type.descriptionAsSafeHTML }}
                              />
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {group.eventTypes.map((type) => {
                        const price =
                          (type.price ?? 0) > 0
                            ? formatPrice(type.price, type.currency ?? undefined, locale)
                            : null;
                        const meta = [
                          price ? t("from_price", { price }) : null,
                          formatServiceDuration(type.length),
                        ]
                          .filter(Boolean)
                          .join(" · ");
                        return (
                          <Link
                            key={type.id}
                            prefetch={false}
                            href={{
                              pathname: `/${user.profile.username}/${type.slug}`,
                              query,
                            }}
                            passHref
                            onClick={(event) => handleEventTypeClick(event, type)}
                            aria-haspopup={hasServiceOptions(type) ? "dialog" : undefined}
                            style={{
                              display: "flex",
                              backgroundColor: theme.card,
                              borderColor,
                              ...eventTypeListItemEmbedStyles,
                            }}
                            className="group items-start gap-4 rounded-2xl border p-4 shadow-sm transition hover:opacity-95"
                            data-testid="event-type-link">
                            {type.eventTypeImageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              // biome-ignore lint/performance/noImgElement: Event image is served from a local API route
                              <img
                                src={type.eventTypeImageUrl}
                                alt={type.title}
                                loading="lazy"
                                className="h-24 w-24 shrink-0 rounded-xl object-cover sm:h-28 sm:w-28"
                              />
                            ) : (
                              <div
                                className="flex h-24 w-24 shrink-0 items-center justify-center rounded-xl sm:h-28 sm:w-28"
                                style={{ backgroundColor: accentSoft, color: theme.accent }}>
                                <Icon name="calendar" className="h-8 w-8 opacity-40" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1 py-0.5">
                              <h2 className="text-[17px] font-bold leading-6" style={{ color: theme.text }}>
                                {type.title}
                              </h2>
                              <div className="mt-0.5 text-[13px] leading-5" style={{ color: mutedTextColor }}>
                                {meta}
                              </div>
                              {type.descriptionAsSafeHTML && (
                                // biome-ignore lint/security/noDangerouslySetInnerHtml: Content is sanitized via markdownToSafeHTML
                                <div
                                  className="mt-1 line-clamp-2 text-[13px] leading-5 [&>*:not(:first-child)]:hidden [&_p]:m-0"
                                  style={{ color: mutedTextColor }}
                                  dangerouslySetInnerHTML={{ __html: type.descriptionAsSafeHTML }}
                                />
                              )}
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </section>
              ))}
            </div>
          )}
        </main>
        <Toaster position="bottom-right" />
      </div>
      {activeOptionsEventType && (
        <EventOptionsDialog
          key={activeOptionsEventType.id}
          eventType={activeOptionsEventType}
          theme={theme}
          username={user.profile.username}
          query={query}
          onClose={() => setActiveOptionsEventType(null)}
        />
      )}
      {isPolicyDialogOpen && (
        <PolicyDialog
          html={bookingPolicyHtml}
          theme={theme}
          onClose={() => setIsPolicyDialogOpen(false)}
        />
      )}
    </div>
  );
}

export default UserPage;
