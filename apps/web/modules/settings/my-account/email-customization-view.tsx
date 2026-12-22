"use client";

import SettingsHeader from "@calcom/features/settings/appDir/SettingsHeader";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import type { RouterOutputs } from "@calcom/trpc/react";
import { EmailReceiptSettings } from "~/settings/my-account/email-receipt-settings";

const EmailCustomizationView = ({ user }: { user: RouterOutputs["viewer"]["me"]["get"] }) => {
  const { t } = useLocale();

  return (
    <SettingsHeader
      title={t("email_customization")}
      description={t("email_customization_description")}>
      <EmailReceiptSettings metadata={user.metadata} />
    </SettingsHeader>
  );
};

export default EmailCustomizationView;
