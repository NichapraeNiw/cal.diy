"use client";

import SettingsHeader from "@calcom/features/settings/appDir/SettingsHeader";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import type { RouterOutputs } from "@calcom/trpc/react";
import { ServiceCategoriesSettings } from "~/settings/my-account/service-categories-settings";

const ServiceCategoriesView = ({ user }: { user: RouterOutputs["viewer"]["me"]["get"] }) => {
  const { t } = useLocale();

  return (
    <SettingsHeader
      title={t("service_categories")}
      description={t("service_categories_description")}>
      <ServiceCategoriesSettings metadata={user.metadata} />
    </SettingsHeader>
  );
};

export default ServiceCategoriesView;
