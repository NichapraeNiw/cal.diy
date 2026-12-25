"use client";

import { formatServiceDuration } from "@calcom/features/eventtypes/lib/serviceOptions";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import classNames from "@calcom/ui/classNames";
import { Input, Label } from "@calcom/ui/components/form";
import { useEffect, useId, useState } from "react";

export function DurationHoursMinutesInput({
  value,
  onChange,
  disabled,
  error,
  label,
  dataTestIdPrefix,
  className,
}: {
  value: number | null | undefined;
  onChange: (minutes: number) => void;
  disabled?: boolean;
  error?: string;
  label?: string;
  dataTestIdPrefix: string;
  className?: string;
}) {
  const { t } = useLocale();
  const id = useId();
  const totalMinutes = typeof value === "number" && value > 0 ? value : 0;
  const [hoursText, setHoursText] = useState(() =>
    totalMinutes > 0 ? String(Math.floor(totalMinutes / 60)) : ""
  );
  const [minutesText, setMinutesText] = useState(() =>
    totalMinutes > 0 ? String(totalMinutes % 60) : ""
  );

  useEffect(() => {
    const nextHours = Math.floor(totalMinutes / 60);
    const nextMinutes = totalMinutes % 60;
    setHoursText((current) => {
      const parsed = Number.parseInt(current || "0", 10) || 0;
      return parsed === nextHours ? current : nextHours > 0 ? String(nextHours) : "";
    });
    setMinutesText((current) => {
      const parsed = Number.parseInt(current || "0", 10) || 0;
      return parsed === nextMinutes ? current : nextMinutes > 0 ? String(nextMinutes) : "";
    });
  }, [totalMinutes]);

  const emitChange = (nextHoursText: string, nextMinutesText: string) => {
    const hours = Math.max(0, Number.parseInt(nextHoursText || "0", 10) || 0);
    const minutes = Math.min(59, Math.max(0, Number.parseInt(nextMinutesText || "0", 10) || 0));
    onChange(hours * 60 + minutes);
  };

  return (
    <div className={classNames("min-w-0", className)} data-testid={dataTestIdPrefix}>
      {label ? <Label className="text-default mb-1.5 block text-sm font-medium">{label}</Label> : null}
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <Label htmlFor={`${id}-hours`} className="text-subtle mb-1 block text-xs font-medium">
            {t("hours")}
          </Label>
          <Input
            id={`${id}-hours`}
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            placeholder="0"
            value={hoursText}
            disabled={disabled}
            data-testid={`${dataTestIdPrefix}-hours`}
            onChange={(event) => {
              const nextHours = event.target.value;
              setHoursText(nextHours);
              emitChange(nextHours, minutesText);
            }}
          />
        </div>
        <div className="min-w-0 flex-1">
          <Label htmlFor={`${id}-minutes`} className="text-subtle mb-1 block text-xs font-medium">
            {t("minutes")}
          </Label>
          <Input
            id={`${id}-minutes`}
            type="number"
            min={0}
            max={59}
            step={1}
            inputMode="numeric"
            placeholder="0"
            value={minutesText}
            disabled={disabled}
            data-testid={`${dataTestIdPrefix}-minutes`}
            onChange={(event) => {
              const nextMinutes = event.target.value;
              setMinutesText(nextMinutes);
              emitChange(hoursText, nextMinutes);
            }}
          />
        </div>
      </div>
      {error ? <p className="text-error mt-1 text-xs">{error}</p> : null}
      {!error && totalMinutes > 0 ? (
        <p className="text-subtle mt-1 text-xs">{formatServiceDuration(totalMinutes)}</p>
      ) : null}
    </div>
  );
}

export default DurationHoursMinutesInput;
