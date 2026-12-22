"use client";

import SettingsHeader from "@calcom/features/settings/appDir/SettingsHeader";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import type { RouterOutputs } from "@calcom/trpc/react";
import { BookingPolicySettings } from "~/settings/my-account/booking-policy-settings";

const PolicyView = ({ user }: { user: RouterOutputs["viewer"]["me"]["get"] }) => {
  const { t } = useLocale();

  return (
    <SettingsHeader title={t("policy_customization")} description={t("policy_customization_description")}>
      <BookingPolicySettings metadata={user.metadata} />
    </SettingsHeader>
  );
};

export default PolicyView;
