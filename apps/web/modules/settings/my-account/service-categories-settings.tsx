"use client";

import SectionBottomActions from "@calcom/features/settings/SectionBottomActions";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import type { ServiceCategory } from "@calcom/prisma/zod-utils";
import { userMetadata as userMetadataSchema } from "@calcom/prisma/zod-utils";
import { trpc } from "@calcom/trpc/react";
import { Button } from "@calcom/ui/components/button";
import { Input, Label } from "@calcom/ui/components/form";
import { showToast } from "@calcom/ui/components/toast";
import { revalidateSettingsServiceCategories } from "app/(use-page-wrapper)/settings/(settings-layout)/my-account/service-categories/actions";
import Link from "next/link";
import { useState } from "react";

function createCategoryId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `cat_${crypto.randomUUID()}`;
  }
  return `cat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function ServiceCategoriesSettings({ metadata }: { metadata: unknown }) {
  const { t } = useLocale();
  const utils = trpc.useUtils();
  const parsedMetadata = userMetadataSchema.safeParse(metadata);
  const initialCategories =
    parsedMetadata.success && parsedMetadata.data?.serviceCategories
      ? parsedMetadata.data.serviceCategories
      : [];
  const [categories, setCategories] = useState<ServiceCategory[]>(initialCategories);
  const [savedCategories, setSavedCategories] = useState<ServiceCategory[]>(initialCategories);
  const isDirty = JSON.stringify(categories) !== JSON.stringify(savedCategories);

  const mutation = trpc.viewer.me.updateProfile.useMutation({
    onSuccess: async (data) => {
      await utils.viewer.me.invalidate();
      revalidateSettingsServiceCategories();
      const parsed = userMetadataSchema.safeParse(data.metadata);
      const nextCategories =
        parsed.success && parsed.data?.serviceCategories ? parsed.data.serviceCategories : [];
      setCategories(nextCategories);
      setSavedCategories(nextCategories);
      showToast(t("settings_updated_successfully"), "success");
    },
    onError: (error) => {
      showToast(error.message || t("error_updating_settings"), "error");
    },
  });

  const updateCategory = (id: string, patch: Partial<ServiceCategory>) => {
    setCategories((current) =>
      current.map((category) => (category.id === id ? { ...category, ...patch } : category))
    );
  };

  const removeCategory = (id: string) => {
    setCategories((current) => current.filter((category) => category.id !== id));
  };

  const moveCategory = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= categories.length) return;
    setCategories((current) => {
      const next = [...current];
      const target = next[targetIndex];
      next[targetIndex] = next[index];
      next[index] = target;
      return next;
    });
  };

  return (
    <>
      <div className="border-subtle mt-6 flex items-center rounded-t-lg border p-6 text-sm">
        <div>
          <p className="text-default text-base font-semibold">{t("service_categories")}</p>
          <p className="text-default">{t("service_categories_description")}</p>
        </div>
      </div>
      <form
        className="mb-6"
        onSubmit={(event) => {
          event.preventDefault();
          const cleanedCategories = categories
            .map((category) => ({
              ...category,
              name: category.name.trim(),
              description: category.description?.trim() || undefined,
              icon: category.icon?.trim() || undefined,
            }))
            .filter((category) => category.name.length > 0);
          mutation.mutate({ metadata: { serviceCategories: cleanedCategories } });
        }}>
        <div className="border-subtle space-y-4 border-x px-6 py-8">
          <p className="text-subtle text-sm">
            {t("service_categories_assignment_help")}{" "}
            <Link href="/event-types" className="text-emphasis underline">
              {t("event_types_page_title")}
            </Link>
            . {t("service_categories_order_help")}
          </p>
          {categories.map((category, index) => (
            <div key={category.id} className="border-subtle rounded-lg border p-4" data-testid="service-category-row">
              <div className="grid gap-3 sm:grid-cols-[90px_minmax(0,1fr)_auto] sm:items-end">
                <div>
                  <Label htmlFor={`category-icon-${index}`} className="text-default mb-1 block text-xs font-medium">
                    {t("category_icon")}
                  </Label>
                  <Input
                    id={`category-icon-${index}`}
                    value={category.icon ?? ""}
                    maxLength={8}
                    placeholder="📅"
                    onChange={(event) => updateCategory(category.id, { icon: event.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor={`category-name-${index}`} className="text-default mb-1 block text-xs font-medium">
                    {t("category_name")}
                  </Label>
                  <Input
                    id={`category-name-${index}`}
                    value={category.name}
                    maxLength={120}
                    onChange={(event) => updateCategory(category.id, { name: event.target.value })}
                  />
                </div>
                <div className="flex items-center gap-1 sm:mb-0.5">
                  <Button
                    type="button"
                    color="minimal"
                    variant="icon"
                    StartIcon="arrow-up"
                    aria-label={`Move ${category.name || "category"} up`}
                    disabled={index === 0 || mutation.isPending}
                    onClick={() => moveCategory(index, -1)}
                  />
                  <Button
                    type="button"
                    color="minimal"
                    variant="icon"
                    StartIcon="arrow-down"
                    aria-label={`Move ${category.name || "category"} down`}
                    disabled={index === categories.length - 1 || mutation.isPending}
                    onClick={() => moveCategory(index, 1)}
                  />
                  <Button
                    type="button"
                    color="minimal"
                    disabled={mutation.isPending}
                    onClick={() => removeCategory(category.id)}>
                    {t("remove")}
                  </Button>
                </div>
              </div>
              <div className="mt-3">
                <Label
                  htmlFor={`category-description-${index}`}
                  className="text-default mb-1 block text-xs font-medium">
                  {t("category_description")}
                </Label>
                <Input
                  id={`category-description-${index}`}
                  value={category.description ?? ""}
                  maxLength={500}
                  onChange={(event) => updateCategory(category.id, { description: event.target.value })}
                />
              </div>
            </div>
          ))}
          <Button
            type="button"
            color="secondary"
            StartIcon="plus"
            disabled={mutation.isPending}
            onClick={() =>
              setCategories((current) => [
                ...current,
                { id: createCategoryId(), name: "", description: "", icon: "" },
              ])
            }>
            {t("add_category")}
          </Button>
        </div>
        <SectionBottomActions align="end">
          <Button
            type="submit"
            color="primary"
            loading={mutation.isPending}
            disabled={!isDirty || mutation.isPending}
            data-testid="update-service-categories-btn">
            {t("update")}
          </Button>
        </SectionBottomActions>
      </form>
    </>
  );
}

export default ServiceCategoriesSettings;
