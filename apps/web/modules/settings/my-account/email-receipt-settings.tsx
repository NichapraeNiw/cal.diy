"use client";

import type { FormValues } from "@calcom/features/eventtypes/lib/types";
import SectionBottomActions from "@calcom/features/settings/SectionBottomActions";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import { md } from "@calcom/lib/markdownIt";
import turndown from "@calcom/lib/turndownService";
import type { EmailTemplates } from "@calcom/prisma/zod-utils";
import { userMetadata as userMetadataSchema } from "@calcom/prisma/zod-utils";
import { trpc } from "@calcom/trpc/react";
import { Button } from "@calcom/ui/components/button";
import { Editor } from "@calcom/ui/components/editor";
import { CheckboxField, TextField } from "@calcom/ui/components/form";
import { showToast } from "@calcom/ui/components/toast";
import { revalidateSettingsEmailCustomization } from "app/(use-page-wrapper)/settings/(settings-layout)/my-account/email-customization/actions";
import { useState } from "react";
import { FormProvider, useForm, useFormContext } from "react-hook-form";

const RECEIPT_SECTIONS = [
  {
    kind: "confirmation",
    labelKey: "receipt_confirmed",
    titlePlaceholderKey: "receipt_title_placeholder_confirmed",
  },
  {
    kind: "request",
    labelKey: "receipt_await_approval",
    titlePlaceholderKey: "receipt_title_placeholder_request",
  },
  {
    kind: "reschedule",
    labelKey: "receipt_reschedule",
    titlePlaceholderKey: "receipt_title_placeholder_reschedule",
  },
  {
    kind: "cancellation",
    labelKey: "receipt_cancel",
    titlePlaceholderKey: "receipt_title_placeholder_cancel",
  },
] as const;

type ReceiptKind = (typeof RECEIPT_SECTIONS)[number]["kind"];

const DETAIL_FIELDS = [
  { key: "showEventTitle", labelKey: "receipt_detail_service", defaultValue: true },
  { key: "showClient", labelKey: "receipt_detail_client", defaultValue: true },
  { key: "showPrice", labelKey: "receipt_detail_price", defaultValue: true },
  { key: "showDateTime", labelKey: "receipt_detail_date_time", defaultValue: true },
  { key: "showDescription", labelKey: "receipt_detail_description", defaultValue: false },
] as const;

type DetailField = (typeof DETAIL_FIELDS)[number];

function getTemplatePath(kind: ReceiptKind, field: string) {
  return `metadata.emailTemplates.${kind}.${field}` as keyof FormValues & string;
}

function getDetailPath(kind: ReceiptKind, key: string) {
  return `metadata.emailTemplates.${kind}.details.${key}` as keyof FormValues & string;
}

function getLegacyDetailPath(kind: ReceiptKind, key: string) {
  return `metadata.emailTemplates.${kind}.${key}` as keyof FormValues & string;
}

function ReceiptTextField({
  kind,
  field,
  label,
  placeholder,
  multiline,
}: {
  kind: ReceiptKind;
  field: "title" | "subtitle" | "body";
  label: string;
  placeholder?: string;
  multiline?: boolean;
}) {
  const formMethods = useFormContext<FormValues>();
  const [firstRender, setFirstRender] = useState(true);
  const path = getTemplatePath(kind, field);
  const legacySubjectPath = getTemplatePath(kind, "subject");
  const watchedValue = formMethods.watch(path) as string | null | undefined;
  const legacySubject = formMethods.watch(legacySubjectPath) as string | null | undefined;
  const value = (watchedValue ?? (field === "title" ? legacySubject : undefined)) ?? "";

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    formMethods.setValue(path, e.target.value, { shouldDirty: true });
    if (field === "title") {
      formMethods.setValue(legacySubjectPath, undefined, { shouldDirty: true });
    }
  };

  if (multiline) {
    return (
      <div>
        <label className="text-default mb-1 block text-sm font-medium">{label}</label>
        <Editor
          getText={() => md.render(value || "")}
          setText={(html: string) => {
            const cleanedValue = html.replace(/&nbsp;/g, " ");
            const markdownValue = turndown(cleanedValue);
            if (markdownValue !== value) {
              formMethods.setValue(path, markdownValue, { shouldDirty: true });
            }
          }}
          placeholder={placeholder}
          firstRender={firstRender}
          setFirstRender={setFirstRender}
          height="120px"
          maxHeight="300px"
        />
      </div>
    );
  }

  return (
    <TextField
      name={path}
      label={label}
      placeholder={placeholder}
      value={value}
      onChange={handleChange}
      className="w-full"
    />
  );
}

function ReceiptDetailToggle({ kind, field }: { kind: ReceiptKind; field: DetailField }) {
  const { t } = useLocale();
  const formMethods = useFormContext<FormValues>();
  const path = getDetailPath(kind, field.key);
  const legacyPath = getLegacyDetailPath(kind, field.key);
  const nestedValue = formMethods.watch(path) as boolean | undefined;
  const legacyValue = formMethods.watch(legacyPath) as boolean | undefined;
  const checked = nestedValue ?? legacyValue ?? field.defaultValue;

  return (
    <CheckboxField
      name={path}
      label={t(field.labelKey)}
      checked={checked}
      onChange={(e) => formMethods.setValue(path, e.target.checked, { shouldDirty: true })}
    />
  );
}

function ReceiptSection({ section }: { section: (typeof RECEIPT_SECTIONS)[number] }) {
  const { t } = useLocale();

  return (
    <div className="stack-y-4 rounded-lg border border-subtle p-4">
      <p className="font-semibold text-emphasis">{t(section.labelKey)}</p>

      <div className="grid gap-4 sm:grid-cols-2">
        <ReceiptTextField
          kind={section.kind}
          field="title"
          label={t("receipt_title")}
          placeholder={t(section.titlePlaceholderKey)}
        />
        <ReceiptTextField
          kind={section.kind}
          field="subtitle"
          label={t("receipt_subtitle")}
          placeholder={t("receipt_subtitle_placeholder")}
        />
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-subtle">{t("receipt_event_details")}</p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {DETAIL_FIELDS.map((field) => (
            <ReceiptDetailToggle key={field.key} kind={section.kind} field={field} />
          ))}
        </div>
      </div>

      <ReceiptTextField
        kind={section.kind}
        field="body"
        label={t("receipt_body")}
        placeholder={t("receipt_body_placeholder")}
        multiline
      />
    </div>
  );
}

export function EmailReceiptSettings({ metadata }: { metadata: unknown }) {
  const { t } = useLocale();
  const utils = trpc.useUtils();

  const parsedMetadata = userMetadataSchema.safeParse(metadata);
  const initialEmailTemplates = parsedMetadata.success ? parsedMetadata.data?.emailTemplates : undefined;

  const formMethods = useForm<{ metadata: { emailTemplates?: EmailTemplates } }>({
    defaultValues: {
      metadata: {
        emailTemplates: initialEmailTemplates ?? {},
      },
    },
  });

  const mutation = trpc.viewer.me.updateProfile.useMutation({
    onSuccess: async (data) => {
      await utils.viewer.me.invalidate();
      revalidateSettingsEmailCustomization();
      showToast(t("settings_updated_successfully"), "success");
      const parsed = userMetadataSchema.safeParse(data.metadata);
      formMethods.reset({
        metadata: {
          emailTemplates: (parsed.success ? parsed.data?.emailTemplates : undefined) ?? {},
        },
      });
    },
    onError: (error) => {
      showToast(error.message || t("error_updating_settings"), "error");
    },
  });

  const handleSubmit = formMethods.handleSubmit((values) => {
    mutation.mutate({
      metadata: {
        emailTemplates: values.metadata.emailTemplates,
      },
    });
  });

  return (
    <>
      <div className="border-subtle mt-6 flex items-center rounded-t-lg border p-6 text-sm">
        <div>
          <p className="text-default text-base font-semibold">{t("submission_receipts")}</p>
          <p className="text-default">{t("submission_receipts_description")}</p>
        </div>
      </div>
      <FormProvider {...formMethods}>
        <form className="mb-6" onSubmit={handleSubmit}>
          <div className="border-subtle stack-y-6 border-x px-6 py-8">
            {RECEIPT_SECTIONS.map((section) => (
              <ReceiptSection key={section.kind} section={section} />
            ))}
          </div>
          <SectionBottomActions align="end">
            <Button
              type="submit"
              color="primary"
              loading={mutation.isPending}
              disabled={!formMethods.formState.isDirty || mutation.isPending}
              data-testid="update-email-receipts-btn">
              {t("update")}
            </Button>
          </SectionBottomActions>
        </form>
      </FormProvider>
    </>
  );
}

export default EmailReceiptSettings;
