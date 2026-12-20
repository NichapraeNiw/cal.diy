"use client";

import type { FormValues } from "@calcom/features/eventtypes/lib/types";
import {
  convertFromSmallestToPresentableCurrencyUnit,
  convertToSmallestCurrencyUnit,
  getCurrencySymbol,
} from "@calcom/lib/currencyConversions";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import type { ServiceOption } from "@calcom/prisma/zod-utils";
import { Button } from "@calcom/ui/components/button";
import { TextField } from "@calcom/ui/components/form";
import { useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";

const DEFAULT_CURRENCY = "usd";

function createOptionId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `opt_${crypto.randomUUID()}`;
  }
  return `opt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function OptionPriceInput({
  value,
  currency,
  onChange,
}: {
  value: number | null | undefined;
  currency: string;
  onChange: (valueInSmallestUnit: number | null) => void;
}) {
  const { t } = useLocale();
  const [textValue, setTextValue] = useState(() => {
    if (!value) return "";
    const presentable = convertFromSmallestToPresentableCurrencyUnit(value, currency);
    return presentable > 0 ? String(presentable) : "";
  });

  useEffect(() => {
    const parsed = Number(textValue);
    const nextValue =
      textValue === "" || Number.isNaN(parsed) ? null : convertToSmallestCurrencyUnit(parsed, currency);
    if (nextValue !== (value ?? null)) {
      if (!value) {
        setTextValue("");
        return;
      }
      const presentable = convertFromSmallestToPresentableCurrencyUnit(value, currency);
      setTextValue(presentable > 0 ? String(presentable) : "");
    }
  }, [value, currency, textValue]);

  return (
    <TextField
      type="number"
      min={0}
      step={0.01}
      label={t("price")}
      data-testid="service-option-price"
      placeholder="0"
      addOnLeading={getCurrencySymbol(currency.toUpperCase())}
      addOnSuffix={currency.toUpperCase()}
      value={textValue}
      onChange={(e) => {
        const nextTextValue = e.target.value;
        setTextValue(nextTextValue);
        const parsed = Number(nextTextValue);
        onChange(
          nextTextValue === "" || Number.isNaN(parsed)
            ? null
            : convertToSmallestCurrencyUnit(parsed, currency)
        );
      }}
    />
  );
}

function ServiceOptionRow({
  option,
  index,
  currency,
  onChange,
  onRemove,
}: {
  option: ServiceOption;
  index: number;
  currency: string;
  onChange: (patch: Partial<ServiceOption>) => void;
  onRemove: () => void;
}) {
  const { t } = useLocale();
  return (
    <div className="rounded-lg border border-subtle p-4" data-testid="service-option-row">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_150px_150px_auto] sm:items-end">
        <TextField
          label={t("option_name")}
          data-testid={`service-option-name-${index}`}
          placeholder={t("option_name")}
          value={option.name}
          onChange={(e) => onChange({ name: e.target.value })}
        />
        <OptionPriceInput
          value={option.price}
          currency={currency}
          onChange={(value) => onChange({ price: value })}
        />
        <TextField
          type="number"
          min={1}
          step={1}
          label={t("duration")}
          data-testid={`service-option-duration-${index}`}
          addOnSuffix={t("minutes")}
          placeholder="0"
          value={option.duration ?? ""}
          onChange={(e) => {
            const rawValue = e.target.value;
            const parsed = Number(rawValue);
            onChange({
              duration: rawValue === "" || Number.isNaN(parsed) ? null : Math.max(1, Math.round(parsed)),
            });
          }}
        />
        <Button
          type="button"
          color="minimal"
          className="justify-center sm:mb-0.5"
          onClick={onRemove}
          data-testid={`service-option-remove-${index}`}>
          {t("remove")}
        </Button>
      </div>
    </div>
  );
}

export function EventServiceOptionsSection() {
  const { t } = useLocale();
  const formMethods = useFormContext<FormValues>();
  const rawOptions = formMethods.watch("metadata.serviceOptions") ?? [];
  const options = rawOptions.map((option, index) => ({
    ...option,
    id: option.id ?? `option-${index}`,
  }));
  const currency = (formMethods.watch("currency") || DEFAULT_CURRENCY).toLowerCase();

  const setOptions = (nextOptions: ServiceOption[]) => {
    formMethods.setValue("metadata.serviceOptions", nextOptions, { shouldDirty: true });
  };

  const addOption = () => {
    setOptions([...options, { id: createOptionId(), name: "", price: null, duration: null }]);
  };

  const updateOption = (index: number, patch: Partial<ServiceOption>) => {
    setOptions(
      options.map((option, optionIndex) => {
        if (optionIndex !== index) return option;
        return {
          ...option,
          id: option.id ?? createOptionId(),
          ...patch,
        };
      })
    );
  };

  const removeOption = (index: number) => {
    setOptions(options.filter((_, optionIndex) => optionIndex !== index));
  };

  return (
    <div className="rounded-lg border border-subtle p-6" data-testid="service-options-section">
      <div className="mb-4">
        <p className="font-semibold text-base text-emphasis">{t("service_options")}</p>
        <p className="mt-1 text-sm text-subtle">{t("service_options_description")}</p>
      </div>
      <div className="space-y-4">
        {options.map((option, index) => (
          <ServiceOptionRow
            key={option.id}
            option={option}
            index={index}
            currency={currency}
            onChange={(patch) => updateOption(index, patch)}
            onRemove={() => removeOption(index)}
          />
        ))}
        <Button type="button" color="secondary" StartIcon="plus" onClick={addOption}>
          {t("add_option")}
        </Button>
      </div>
    </div>
  );
}

export default EventServiceOptionsSection;
