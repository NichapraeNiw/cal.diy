"use client";

import type { FormValues } from "@calcom/features/eventtypes/lib/types";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import { userMetadata } from "@calcom/prisma/zod-utils";
import { trpc } from "@calcom/trpc/react";
import { Label, Select } from "@calcom/ui/components/form";
import Link from "next/link";
import { useFormContext } from "react-hook-form";

export function EventServiceCategorySection() {
  const { t } = useLocale();
  const formMethods = useFormContext<FormValues>();
  const { data: user } = trpc.viewer.me.get.useQuery();
  const parsedMetadata = userMetadata.safeParse(user?.metadata);
  const categories = parsedMetadata.success ? parsedMetadata.data?.serviceCategories ?? [] : [];
  const selectedCategoryId = formMethods.watch("metadata.serviceCategoryId") ?? "";

  const options = [
    { value: "", label: t("no_service_category") },
    ...categories.map((category) => ({
      value: category.id,
      label: category.icon ? `${category.icon} ${category.name}` : category.name,
    })),
  ];
  const selectedOption = options.find((option) => option.value === selectedCategoryId) ?? options[0];

  return (
    <div className="rounded-lg border border-subtle p-6" data-testid="service-category-section">
      <div className="mb-4">
        <p className="font-semibold text-base text-emphasis">{t("service_category")}</p>
        <p className="mt-1 text-sm text-subtle">{t("service_category_description")}</p>
      </div>
      <div className="max-w-md">
        <Label>{t("service_category")}</Label>
        <Select
          value={selectedOption}
          options={options}
          isSearchable={false}
          name="metadata.serviceCategoryId"
          className="mt-1 text-sm"
          onChange={(option) => {
            formMethods.setValue("metadata.serviceCategoryId", option?.value || undefined, {
              shouldDirty: true,
            });
          }}
        />
      </div>
      {categories.length === 0 ? (
        <p className="mt-3 text-sm text-subtle">
          {t("service_category_empty_help")}{" "}
          <Link href="/settings/my-account/service-categories" className="text-emphasis underline">
            {t("service_categories")}
          </Link>
        </p>
      ) : null}
    </div>
  );
}

export default EventServiceCategorySection;
