"use client";

import SectionBottomActions from "@calcom/features/settings/SectionBottomActions";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import { md } from "@calcom/lib/markdownIt";
import turndown from "@calcom/lib/turndownService";
import { userMetadata as userMetadataSchema } from "@calcom/prisma/zod-utils";
import { trpc } from "@calcom/trpc/react";
import { Button } from "@calcom/ui/components/button";
import { Editor } from "@calcom/ui/components/editor";
import { showToast } from "@calcom/ui/components/toast";
import { revalidateSettingsPolicy } from "app/(use-page-wrapper)/settings/(settings-layout)/my-account/policy/actions";
import { useState } from "react";

export function BookingPolicySettings({ metadata }: { metadata: unknown }) {
  const { t } = useLocale();
  const utils = trpc.useUtils();

  const parsedMetadata = userMetadataSchema.safeParse(metadata);
  const initialPolicy = parsedMetadata.success ? (parsedMetadata.data?.bookingPolicy ?? "") : "";
  const [policy, setPolicy] = useState(initialPolicy);
  const [savedPolicy, setSavedPolicy] = useState(initialPolicy);
  const [firstRender, setFirstRender] = useState(true);
  const isDirty = policy !== savedPolicy;

  const mutation = trpc.viewer.me.updateProfile.useMutation({
    onSuccess: async (data) => {
      await utils.viewer.me.invalidate();
      revalidateSettingsPolicy();
      const parsed = userMetadataSchema.safeParse(data.metadata);
      const nextPolicy = parsed.success ? (parsed.data?.bookingPolicy ?? "") : policy;
      setPolicy(nextPolicy);
      setSavedPolicy(nextPolicy);
      showToast(t("settings_updated_successfully"), "success");
    },
    onError: (error) => {
      showToast(error.message || t("error_updating_settings"), "error");
    },
  });

  return (
    <>
      <div className="border-subtle mt-6 flex items-center rounded-t-lg border p-6 text-sm">
        <div>
          <p className="text-default text-base font-semibold">{t("policy_customization")}</p>
          <p className="text-default">{t("policy_customization_description")}</p>
        </div>
      </div>
      <form
        className="mb-6"
        onSubmit={(event) => {
          event.preventDefault();
          mutation.mutate({ metadata: { bookingPolicy: policy } });
        }}>
        <div className="border-subtle border-x px-6 py-8">
          <Editor
            getText={() => md.render(policy || "")}
            setText={(html: string) => {
              const cleanedValue = html.replace(/&nbsp;/g, " ");
              const markdownValue = turndown(cleanedValue);
              if (markdownValue !== policy) {
                setPolicy(markdownValue);
              }
            }}
            placeholder={t("policy_editor_placeholder")}
            firstRender={firstRender}
            setFirstRender={setFirstRender}
            height="320px"
            maxHeight="600px"
          />
        </div>
        <SectionBottomActions align="end">
          <Button
            type="submit"
            color="primary"
            loading={mutation.isPending}
            disabled={!isDirty || mutation.isPending}
            data-testid="update-booking-policy-btn">
            {t("update")}
          </Button>
        </SectionBottomActions>
      </form>
    </>
  );
}

export default BookingPolicySettings;
