"use client";

import type {
  ProfileHeadingFont,
  ProfileThemeLayout,
  ProfileThemePreset,
  ResolvedProfileTheme,
} from "@calcom/features/profile/lib/profileTheme";
import {
  getProfileHeadingFontFamily,
  getProfileSubheadingFontFamily,
  hexToRgba,
  PROFILE_HEADING_FONTS,
  PROFILE_THEME_PRESET_ORDER,
  PROFILE_THEME_PRESETS,
  resolveProfileTheme,
} from "@calcom/features/profile/lib/profileTheme";
import SectionBottomActions from "@calcom/features/settings/SectionBottomActions";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import { userMetadata } from "@calcom/prisma/zod-utils";
import { trpc } from "@calcom/trpc/react";
import { Button } from "@calcom/ui/components/button";
import { showToast } from "@calcom/ui/components/toast";
import { revalidateSettingsAppearance } from "app/(use-page-wrapper)/settings/(settings-layout)/my-account/appearance/actions";
import classNames from "classnames";
import { useEffect, useState } from "react";

const PRESET_LABEL_KEYS: Record<ProfileThemePreset, string> = {
  cream: "profile_theme_preset_cream",
  sage: "profile_theme_preset_sage",
  classic: "profile_theme_preset_classic",
  midnight: "profile_theme_preset_midnight",
};

const FONT_LABEL_KEYS: Record<ProfileHeadingFont, string> = {
  unbounded: "profile_theme_font_unbounded",
  playfair: "profile_theme_font_playfair",
  inter: "profile_theme_font_inter",
  system: "profile_theme_font_system",
};

type ColorKey = "background" | "hero" | "card" | "accent" | "text";

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [textValue, setTextValue] = useState(value);

  useEffect(() => {
    setTextValue(value);
  }, [value]);

  return (
    <div>
      <label className="text-default mb-1.5 block text-xs font-medium">{label}</label>
      <div className="border-subtle flex h-9 items-center overflow-hidden rounded-md border">
        <input
          type="color"
          value={value}
          aria-label={label}
          onChange={(e) => onChange(e.target.value)}
          className="h-full w-10 shrink-0 cursor-pointer border-0 bg-transparent p-1"
        />
        <input
          type="text"
          value={textValue}
          maxLength={7}
          spellCheck={false}
          aria-label={label}
          onChange={(e) => {
            const next = e.target.value;
            setTextValue(next);
            if (/^#[0-9a-fA-F]{6}$/.test(next)) {
              onChange(next.toLowerCase());
            }
          }}
          onBlur={() => {
            if (!/^#[0-9a-fA-F]{6}$/.test(textValue)) {
              setTextValue(value);
            }
          }}
          className="bg-default text-default h-full min-w-0 flex-1 border-0 px-2 font-mono text-xs uppercase outline-none"
        />
      </div>
    </div>
  );
}

export function ProfileThemeSettings({
  name,
  username,
  metadata,
}: {
  name: string | null;
  username: string | null;
  metadata: unknown;
}) {
  const { t } = useLocale();
  const utils = trpc.useUtils();
  const parsedMetadata = userMetadata.safeParse(metadata);
  const initialTheme = resolveProfileTheme(
    parsedMetadata.success ? parsedMetadata.data?.profileTheme : undefined
  );
  const [theme, setTheme] = useState<ResolvedProfileTheme>(initialTheme);
  const [isDirty, setIsDirty] = useState(false);

  const mutation = trpc.viewer.me.updateProfile.useMutation({
    onSuccess: async () => {
      await utils.viewer.me.invalidate();
      revalidateSettingsAppearance();
      showToast(t("settings_updated_successfully"), "success");
      setIsDirty(false);
    },
    onError: (error) => {
      showToast(error.message || t("error_updating_settings"), "error");
    },
  });

  const handlePresetSelect = (preset: ProfileThemePreset) => {
    const presetValues = PROFILE_THEME_PRESETS[preset];
    setTheme((current) => ({ ...current, ...presetValues, preset }));
    setIsDirty(true);
  };

  const handleColorChange = (key: ColorKey, value: string) => {
    setTheme((current) => ({ ...current, [key]: value, preset: "custom" }));
    setIsDirty(true);
  };

  const handleLayoutChange = (layout: ProfileThemeLayout) => {
    setTheme((current) => ({ ...current, layout }));
    setIsDirty(true);
  };

  const handleFontChange = (headingFont: ProfileHeadingFont) => {
    setTheme((current) => ({ ...current, headingFont, preset: "custom" }));
    setIsDirty(true);
  };

  return (
    <>
      <div className="border-subtle mt-6 flex items-center rounded-t-lg border p-6 text-sm">
        <div>
          <p className="text-default text-base font-semibold">{t("profile_theme")}</p>
          <p className="text-default">{t("profile_theme_description")}</p>
        </div>
      </div>
      <form
        className="mb-6"
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate({
            metadata: {
              profileTheme: {
                preset: theme.preset,
                layout: theme.layout,
                background: theme.background,
                hero: theme.hero,
                card: theme.card,
                accent: theme.accent,
                text: theme.text,
                headingFont: theme.headingFont,
              },
            },
          });
        }}>
        <div className="border-subtle space-y-8 border-x px-6 py-8">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
            <div className="space-y-6">
              <div>
                <p className="text-default mb-3 text-sm font-medium">{t("profile_theme_preset")}</p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {PROFILE_THEME_PRESET_ORDER.map((preset) => {
                    const presetValues = PROFILE_THEME_PRESETS[preset];
                    const isSelected = theme.preset === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handlePresetSelect(preset)}
                        className={classNames(
                          "group rounded-lg border p-2 text-left transition",
                          isSelected
                            ? "border-emphasis ring-2 ring-emphasis/20"
                            : "border-subtle hover:border-emphasis"
                        )}>
                        <div
                          className="relative h-16 overflow-hidden rounded-md border border-black/10"
                          style={{ backgroundColor: presetValues.background }}>
                          <div
                            className="mx-2 mt-2 h-5 rounded"
                            style={{ backgroundColor: presetValues.hero }}
                          />
                          <div
                            className="mx-2 mt-1 flex items-center gap-1 rounded bg-white/80 p-1"
                            style={{ backgroundColor: presetValues.card }}>
                            <div
                              className="h-5 w-5 rounded"
                              style={{ backgroundColor: presetValues.accent }}
                            />
                            <div className="flex-1 space-y-1">
                              <div
                                className="h-1.5 w-3/4 rounded"
                                style={{ backgroundColor: presetValues.text, opacity: 0.7 }}
                              />
                              <div
                                className="h-1 w-1/2 rounded"
                                style={{ backgroundColor: presetValues.text, opacity: 0.3 }}
                              />
                            </div>
                          </div>
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className="text-default text-xs font-medium">
                            {t(PRESET_LABEL_KEYS[preset])}
                          </span>
                          {isSelected && (
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: presetValues.accent }}
                            />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
                {theme.preset === "custom" && (
                  <p className="text-muted mt-2 text-xs">{t("profile_theme_custom_selected")}</p>
                )}
              </div>

              <div>
                <p className="text-default mb-3 text-sm font-medium">{t("profile_theme_layout")}</p>
                <div className="border-subtle inline-flex rounded-md border p-1">
                  {(["grid", "list"] as const).map((layoutOption) => (
                    <button
                      key={layoutOption}
                      type="button"
                      onClick={() => handleLayoutChange(layoutOption)}
                      className={classNames(
                        "rounded px-3 py-1.5 text-xs font-medium transition",
                        theme.layout === layoutOption
                          ? "bg-emphasis text-emphasis"
                          : "text-default hover:bg-subtle"
                      )}>
                      {layoutOption === "grid"
                        ? t("profile_theme_layout_grid")
                        : t("profile_theme_layout_list")}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-default mb-3 text-sm font-medium">{t("profile_theme_colors")}</p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <ColorField
                    label={t("profile_theme_background")}
                    value={theme.background}
                    onChange={(value) => handleColorChange("background", value)}
                  />
                  <ColorField
                    label={t("profile_theme_hero")}
                    value={theme.hero}
                    onChange={(value) => handleColorChange("hero", value)}
                  />
                  <ColorField
                    label={t("profile_theme_card")}
                    value={theme.card}
                    onChange={(value) => handleColorChange("card", value)}
                  />
                  <ColorField
                    label={t("profile_theme_accent")}
                    value={theme.accent}
                    onChange={(value) => handleColorChange("accent", value)}
                  />
                  <ColorField
                    label={t("profile_theme_text")}
                    value={theme.text}
                    onChange={(value) => handleColorChange("text", value)}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="profile-theme-heading-font"
                  className="text-default mb-2 block text-sm font-medium">
                  {t("profile_theme_heading_font")}
                </label>
                <select
                  id="profile-theme-heading-font"
                  value={theme.headingFont}
                  onChange={(e) => handleFontChange(e.target.value as ProfileHeadingFont)}
                  className="border-default bg-default text-default h-9 w-full max-w-xs rounded-md border px-3 text-sm">
                  {PROFILE_HEADING_FONTS.map((font) => (
                    <option key={font} value={font}>
                      {t(FONT_LABEL_KEYS[font])}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <p className="text-default mb-3 text-sm font-medium">{t("profile_theme_preview")}</p>
              <div
                className="overflow-hidden rounded-xl border shadow-sm"
                style={{ backgroundColor: theme.background, borderColor: hexToRgba(theme.accent, 0.14) }}>
                <div className="px-3 pb-3 pt-4 text-center" style={{ backgroundColor: theme.hero }}>
                  <p
                    className="truncate text-[15px] font-semibold uppercase tracking-[0.1em]"
                    style={{
                      color: theme.accent,
                      fontFamily: getProfileHeadingFontFamily(theme.headingFont),
                    }}>
                    {name || "Your name"}
                  </p>
                  <div
                    className="mx-auto my-2 h-px w-6 opacity-40"
                    style={{ backgroundColor: theme.accent }}
                  />
                  <p
                    className="truncate pl-[0.4em] text-[8px] uppercase tracking-[0.4em] opacity-80"
                    style={{
                      color: theme.accent,
                      fontFamily: getProfileSubheadingFontFamily(),
                    }}>
                    @{username || "username"}
                  </p>
                </div>
                <div className="space-y-3 p-3">
                  <div
                    className="rounded-lg border p-2.5"
                    style={{
                      backgroundColor: theme.card,
                      borderColor: hexToRgba(theme.accent, 0.14),
                    }}>
                    <div className="flex gap-2.5">
                      <div
                        className="h-14 w-11 shrink-0 rounded-md"
                        style={{ backgroundColor: hexToRgba(theme.accent, 0.15) }}
                      />
                      <div className="min-w-0 flex-1 pt-1">
                        <div
                          className="h-2 w-4/5 rounded"
                          style={{ backgroundColor: theme.text, opacity: 0.85 }}
                        />
                        <div
                          className="mt-1.5 h-1.5 w-3/5 rounded"
                          style={{ backgroundColor: theme.text, opacity: 0.3 }}
                        />
                      </div>
                    </div>
                  </div>
                  <div
                    className="flex h-7 items-center justify-center rounded-lg text-[10px] font-bold"
                    style={{ backgroundColor: theme.accent, color: theme.card }}>
                    {t("book_an_appointment")}
                  </div>
                </div>
              </div>
              <p className="text-muted mt-2 text-xs">{t("profile_theme_preview_note")}</p>
            </div>
          </div>
        </div>
        <SectionBottomActions align="end">
          <Button
            type="submit"
            color="primary"
            loading={mutation.isPending}
            disabled={!isDirty || mutation.isPending}
            data-testid="update-profile-theme-btn">
            {t("update")}
          </Button>
        </SectionBottomActions>
      </form>
    </>
  );
}

export default ProfileThemeSettings;
