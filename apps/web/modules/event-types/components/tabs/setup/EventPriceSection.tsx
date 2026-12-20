"use client";

import { currencyOptions } from "@calcom/app-store/stripepayment/lib/currencyOptions";
import type { FormValues } from "@calcom/features/eventtypes/lib/types";
import {
  convertFromSmallestToPresentableCurrencyUnit,
  convertToSmallestCurrencyUnit,
  getCurrencySymbol,
} from "@calcom/lib/currencyConversions";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import { SelectField, TextField } from "@calcom/ui/components/form";
import { useEffect, useState } from "react";
import { useFormContext } from "react-hook-form";

const DEFAULT_CURRENCY = "usd";

function PriceInput({
  value,
  currency,
  onChange,
}: {
  value: number;
  currency: string;
  onChange: (valueInSmallestUnit: number) => void;
}) {
  const { t } = useLocale();
  const [textValue, setTextValue] = useState(() => {
    const presentable = convertFromSmallestToPresentableCurrencyUnit(value, currency);
    return presentable > 0 ? String(presentable) : "";
  });

  useEffect(() => {
    const parsed = Number(textValue);
    const textValueInSmallestUnit =
      textValue === "" || Number.isNaN(parsed) ? 0 : convertToSmallestCurrencyUnit(parsed, currency);
    if (textValueInSmallestUnit !== value) {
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
      data-testid="event-price"
      placeholder="0"
      addOnLeading={getCurrencySymbol(currency.toUpperCase())}
      addOnSuffix={currency.toUpperCase()}
      value={textValue}
      onChange={(e) => {
        const nextTextValue = e.target.value;
        setTextValue(nextTextValue);
        const parsed = Number(nextTextValue);
        onChange(
          nextTextValue === "" || Number.isNaN(parsed) ? 0 : convertToSmallestCurrencyUnit(parsed, currency)
        );
      }}
    />
  );
}

export function EventPriceSection() {
  const { t } = useLocale();
  const formMethods = useFormContext<FormValues>();
  const price = formMethods.watch("price") ?? 0;
  const currency = formMethods.watch("currency") || DEFAULT_CURRENCY;
  const selectedCurrency =
    currencyOptions.find((option) => option.value === currency.toLowerCase()) ?? currencyOptions[0];

  const handleCurrencyChange = (nextCurrency: string) => {
    if (nextCurrency === currency) return;
    if (price > 0) {
      const presentablePrice = convertFromSmallestToPresentableCurrencyUnit(price, currency);
      formMethods.setValue("price", convertToSmallestCurrencyUnit(presentablePrice, nextCurrency), {
        shouldDirty: true,
      });
    }
    formMethods.setValue("currency", nextCurrency, { shouldDirty: true });
  };

  return (
    <div className="rounded-lg border border-subtle p-6">
      <div className="mb-4">
        <p className="font-semibold text-base text-emphasis">{t("event_price")}</p>
        <p className="mt-1 text-sm text-subtle">{t("event_price_description")}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <PriceInput
          value={price}
          currency={currency}
          onChange={(valueInSmallestUnit) =>
            formMethods.setValue("price", valueInSmallestUnit, { shouldDirty: true })
          }
        />
        <SelectField
          label={t("currency")}
          options={currencyOptions}
          value={selectedCurrency}
          isSearchable
          onChange={(option) => {
            if (option) handleCurrencyChange(option.value);
          }}
        />
      </div>
    </div>
  );
}

export default EventPriceSection;
