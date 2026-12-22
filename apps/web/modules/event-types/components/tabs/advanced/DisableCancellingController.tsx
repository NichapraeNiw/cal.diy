import { LearnMoreLink } from "@calcom/features/eventtypes/components/LearnMoreLink";
import type {
  EventTypeSetup,
  FormValues,
  SettingsToggleClassNames,
} from "@calcom/features/eventtypes/lib/types";
import ServerTrans from "@calcom/lib/components/ServerTrans";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import classNames from "@calcom/ui/classNames";
import { Input, SettingsToggle } from "@calcom/ui/components/form";
import { RadioField } from "@calcom/ui/components/radio";
import * as RadioGroup from "@radix-ui/react-radio-group";
import { useEffect, useState } from "react";
import { Controller, useFormContext } from "react-hook-form";

type DisableCancellingControllerProps = {
  eventType: EventTypeSetup;
  customClassNames?: SettingsToggleClassNames;
};

export default function DisableCancellingController({
  eventType,
  customClassNames,
}: DisableCancellingControllerProps) {
  const { t } = useLocale();
  const formMethods = useFormContext<FormValues>();

  const currentMinimumCancellationNotice = formMethods.watch("metadata.minimumCancellationNotice");
  const [minimumCancellationNoticeValue, setMinimumCancellationNoticeValue] = useState<number>(
    currentMinimumCancellationNotice && currentMinimumCancellationNotice > 0
      ? currentMinimumCancellationNotice
      : 60
  );
  const [shouldShowRadioButtons, setShouldShowRadioButtons] = useState(
    Boolean(
      eventType.disableCancelling ||
        (currentMinimumCancellationNotice && currentMinimumCancellationNotice > 0)
    )
  );

  useEffect(() => {
    if (currentMinimumCancellationNotice && currentMinimumCancellationNotice > 0) {
      setMinimumCancellationNoticeValue(currentMinimumCancellationNotice);
    }
  }, [currentMinimumCancellationNotice]);

  return (
    <div className="block items-start sm:flex">
      <div className="w-full">
        <Controller
          name="disabledCancelling"
          control={formMethods.control}
          render={({ field: { onChange } }) => (
            <SettingsToggle
              labelClassName={classNames("text-sm", customClassNames?.label)}
              toggleSwitchAtTheEnd={true}
              switchContainerClassName={classNames(
                "border-subtle rounded-lg border py-6 px-4 sm:px-6",
                shouldShowRadioButtons && "rounded-b-none",
                customClassNames?.container
              )}
              childrenClassName={classNames("lg:ml-0", customClassNames?.children)}
              descriptionClassName={customClassNames?.description}
              title={t("disable_cancelling")}
              data-testid="disable-cancelling-toggle"
              description={
                <LearnMoreLink
                  t={t}
                  i18nKey="description_disable_cancelling"
                  href="https://cal.com/help/event-types/disable-canceling-rescheduling#disable-cancelling"
                />
              }
              checked={shouldShowRadioButtons}
              onCheckedChange={(val) => {
                if (val) {
                  onChange(true);
                  formMethods.setValue("metadata.minimumCancellationNotice", null, { shouldDirty: true });
                  setShouldShowRadioButtons(true);
                } else {
                  onChange(false);
                  formMethods.setValue("metadata.minimumCancellationNotice", null, { shouldDirty: true });
                  setShouldShowRadioButtons(false);
                }
              }}>
              {shouldShowRadioButtons && (
                <div className="border-subtle rounded-b-lg border border-t-0 p-6">
                  <RadioGroup.Root
                    value={
                      formMethods.watch("disabledCancelling")
                        ? "always"
                        : currentMinimumCancellationNotice && currentMinimumCancellationNotice > 0
                          ? "notice"
                          : "always"
                    }
                    onValueChange={(val) => {
                      if (val === "always") {
                        onChange(true);
                        formMethods.setValue("metadata.minimumCancellationNotice", null, {
                          shouldDirty: true,
                        });
                        setMinimumCancellationNoticeValue(0);
                      } else if (val === "notice") {
                        onChange(false);
                        const valueToSet =
                          minimumCancellationNoticeValue > 0 ? minimumCancellationNoticeValue : 60;
                        formMethods.setValue("metadata.minimumCancellationNotice", valueToSet, {
                          shouldDirty: true,
                        });
                        setMinimumCancellationNoticeValue(valueToSet);
                      }
                    }}>
                    <div className="flex flex-col flex-wrap justify-start gap-y-2">
                      <RadioField label={t("always")} id="cancel-always" value="always" />
                      <RadioField
                        className="items-center"
                        label={
                          <ServerTrans
                            t={t}
                            i18nKey="when_less_than_minutes_before_meeting"
                            components={[
                              <div
                                key="when_less_than_minutes_before_meeting"
                                className="mx-2 inline-flex items-center">
                                <Input
                                  type="number"
                                  min={1}
                                  onChange={(evt) => {
                                    const val = Number(evt.target?.value);
                                    if (val > 0) {
                                      setMinimumCancellationNoticeValue(val);
                                      formMethods.setValue("metadata.minimumCancellationNotice", val, {
                                        shouldDirty: true,
                                      });
                                    }
                                  }}
                                  className="m-0! block w-20 border-default text-sm [appearance:textfield] focus:z-10"
                                  defaultValue={
                                    currentMinimumCancellationNotice && currentMinimumCancellationNotice > 0
                                      ? currentMinimumCancellationNotice
                                      : 60
                                  }
                                />
                              </div>,
                            ]}
                          />
                        }
                        id="cancel-notice"
                        value="notice"
                      />
                    </div>
                  </RadioGroup.Root>
                </div>
              )}
            </SettingsToggle>
          )}
        />
      </div>
    </div>
  );
}
