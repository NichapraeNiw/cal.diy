import dayjs from "@calcom/dayjs";
import { formatPrice } from "@calcom/lib/currencyConversions";
import { markdownToSafeHTML } from "@calcom/lib/markdownToSafeHTML";
import { TimeFormat } from "@calcom/lib/timeFormat";
import type { CalendarEvent, Person } from "@calcom/types/Calendar";
import type { TFunction } from "i18next";
import {
  AppsStatus,
  BaseEmailHtml,
  Info,
  LocationInfo,
  ManageLink,
  UserFieldsResponses,
  WhenInfo,
  WhoInfo,
} from "../components";
import { PersonInfo } from "../components/WhoInfo";

export const BaseScheduledEmail = (
  props: {
    calEvent: CalendarEvent;
    attendee: Person;
    timeZone: string;
    includeAppsStatus?: boolean;
    t: TFunction;
    locale: string;
    timeFormat: TimeFormat | undefined;
    isOrganizer?: boolean;
    reassigned?: { name: string | null; email: string; reason?: string; byUser?: string };
  } & Partial<React.ComponentProps<typeof BaseEmailHtml>>
) => {
  const { t, timeZone, locale, timeFormat: timeFormat_ } = props;

  const timeFormat = timeFormat_ ?? TimeFormat.TWELVE_HOUR;

  const customTemplate = props.calEvent.customEmailTemplate;
  const customDetails = {
    showEventTitle: customTemplate?.details?.showEventTitle ?? true,
    showSubcategory: customTemplate?.details?.showSubcategory ?? true,
    showClient: customTemplate?.details?.showClient ?? true,
    showDateTime: customTemplate?.details?.showDateTime ?? true,
    showPrice: customTemplate?.details?.showPrice ?? true,
    showLocation: customTemplate?.details?.showLocation ?? false,
    showDescription: customTemplate?.details?.showDescription ?? false,
    showWho: customTemplate?.details?.showWho ?? false,
  };
  const templateData = props.calEvent.emailTemplateData;
  const serviceTitle = templateData?.serviceTitle || props.calEvent.title;
  const subcategoryName = templateData?.subcategoryName;
  const clientName = props.calEvent.attendees[0]?.name || props.calEvent.attendees[0]?.email;
  const price =
    typeof templateData?.price === "number" && templateData.price > 0
      ? formatPrice(templateData.price, templateData.currency ?? undefined, locale)
      : undefined;

  function getRecipientStart(format: string) {
    return dayjs(props.calEvent.startTime).tz(timeZone).format(format);
  }

  function getRecipientEnd(format: string) {
    return dayjs(props.calEvent.endTime).tz(timeZone).format(format);
  }

  const subject = t(props.subject || "confirmed_event_type_subject", {
    eventType: props.calEvent.type,
    name: props.calEvent.team?.name || props.calEvent.organizer.name,
    date: `${getRecipientStart("h:mma")} - ${getRecipientEnd("h:mma")}, ${t(
      getRecipientStart("dddd").toLowerCase()
    )}, ${t(getRecipientStart("MMMM").toLowerCase())} ${getRecipientStart("D, YYYY")}`,
    interpolation: { escapeValue: false },
  });

  let rescheduledBy = props.calEvent.rescheduledBy;
  if (rescheduledBy) {
    const people = [
      props.calEvent.organizer,
      ...(props.calEvent.team?.members ?? []),
      ...props.calEvent.attendees,
    ];
    const normalized = rescheduledBy.toLowerCase();
    const match = people.find(
      (person) =>
        person.email?.toLowerCase() === normalized || person.name?.toLowerCase() === normalized
    );
    const display = match?.name || match?.email || rescheduledBy;
    if (
      rescheduledBy === props.calEvent.organizer.email &&
      props.calEvent.hideOrganizerEmail
    ) {
      rescheduledBy = match?.name || undefined;
    } else {
      rescheduledBy = display;
    }
  }

  return (
    <BaseEmailHtml
      hideLogo={Boolean(props.calEvent.platformClientId) || Boolean(props.calEvent.hideBranding)}
      headerType={props.headerType || "checkCircle"}
      subject={props.subject || subject}
      title={
        customTemplate?.title ||
        t(
          props.title
            ? props.title
            : props.calEvent.recurringEvent?.count
              ? "your_event_has_been_scheduled_recurring"
              : "your_event_has_been_scheduled"
        )
      }
      callToAction={
        props.callToAction === null
          ? null
          : props.callToAction || <ManageLink attendee={props.attendee} calEvent={props.calEvent} />
      }
      subtitle={
        customTemplate?.subtitle
          ? customTemplate.subtitle
          : props.subtitle || <>{t("emailed_you_and_any_other_attendees")}</>
      }>
      {props.calEvent.rejectionReason && (
        <>
          <Info label={t("rejection_reason")} description={props.calEvent.rejectionReason} withSpacer />
        </>
      )}
      {props.calEvent.cancellationReason && (
        <Info
          label={t(
            props.calEvent.cancellationReason.startsWith("$RCH$")
              ? "reason_for_reschedule"
              : "cancellation_reason"
          )}
          description={
            !!props.calEvent.cancellationReason && props.calEvent.cancellationReason.replace("$RCH$", "")
          } // Removing flag to distinguish reschedule from cancellation
          withSpacer
        />
      )}
      {props.reassigned && !props.reassigned.byUser && (
        <>
          <Info
            label={t("reassigned_to")}
            description={
              <PersonInfo name={props.reassigned.name || undefined} email={props.reassigned.email} />
            }
            withSpacer
          />
          {props.reassigned?.reason && (
            <Info label={t("reason")} description={props.reassigned.reason} withSpacer />
          )}
        </>
      )}
      {props.reassigned && props.reassigned.byUser && (
        <>
          <Info label={t("reassigned_by")} description={props.reassigned.byUser} withSpacer />
          {props.reassigned?.reason && (
            <Info label={t("reason")} description={props.reassigned.reason} withSpacer />
          )}
        </>
      )}
      {rescheduledBy && <Info label={t("rescheduled_by")} description={rescheduledBy} withSpacer />}
      {customTemplate ? (
        <>
          {customDetails.showEventTitle && (
            <Info
              label={t("service")}
              description={`${serviceTitle}${subcategoryName ? `\n${subcategoryName}` : ""}`}
              withSpacer
            />
          )}
          {customDetails.showClient && clientName && (
            <Info label={t("client")} description={clientName} withSpacer />
          )}
          {customDetails.showPrice && price && <Info label={t("price")} description={price} withSpacer />}
          {customDetails.showDateTime && (
            <WhenInfo
              timeFormat={timeFormat}
              calEvent={props.calEvent}
              t={t}
              timeZone={timeZone}
              locale={locale}
              hideTimeZone
              disableLineThrough
              labelOverride={t("receipt_date_and_time")}
            />
          )}
          {customDetails.showLocation && <LocationInfo calEvent={props.calEvent} t={t} />}
          {customDetails.showDescription && (
            <Info label={t("description")} description={props.calEvent.description} withSpacer formatted />
          )}
          {customTemplate.body && (
            <div
              style={{
                marginTop: 16,
                color: "#101010",
                fontWeight: 400,
                lineHeight: "24px",
              }}
              // biome-ignore lint/security/noDangerouslySetInnerHtml: Content is sanitized via markdownToSafeHTML
              dangerouslySetInnerHTML={{
                __html: markdownToSafeHTML(customTemplate.body)
                  .replaceAll(
                    "<p>",
                    '<p style="color:#101010;font-weight:400;line-height:24px;margin:0 0 8px 0;">'
                  )
                  .replaceAll(
                    "<li>",
                    '<li style="color:#101010;font-weight:400;line-height:24px;">'
                  ),
              }}
            />
          )}
        </>
      ) : (
        <>
          <Info label={t("what")} description={props.calEvent.title} withSpacer />
          <WhenInfo
            timeFormat={timeFormat}
            calEvent={props.calEvent}
            t={t}
            timeZone={timeZone}
            locale={locale}
          />
          <WhoInfo calEvent={props.calEvent} t={t} />
          <LocationInfo calEvent={props.calEvent} t={t} />
          <Info label={t("description")} description={props.calEvent.description} withSpacer formatted />
          <Info label={t("additional_notes")} description={props.calEvent.additionalNotes} withSpacer />
        </>
      )}
      {props.includeAppsStatus && <AppsStatus calEvent={props.calEvent} t={t} />}
      {props.isOrganizer && props.calEvent.assignmentReason && (
        <Info
          label={t("assignment_reason")}
          description={`${t(props.calEvent.assignmentReason.category)}${props.calEvent.assignmentReason.details ? `: ${props.calEvent.assignmentReason.details}` : ""}`}
          withSpacer
        />
      )}
      <UserFieldsResponses t={t} calEvent={props.calEvent} isOrganizer={props.isOrganizer} />
      {props.calEvent.paymentInfo?.amount && (
        <Info
          label={props.calEvent.paymentInfo.paymentOption === "HOLD" ? t("no_show_fee") : t("price")}
          description={formatPrice(
            props.calEvent.paymentInfo.amount,
            props.calEvent.paymentInfo.currency,
            props.attendee.language.locale
          )}
          withSpacer
        />
      )}
    </BaseEmailHtml>
  );
};
