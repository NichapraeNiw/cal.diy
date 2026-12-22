"use client";

import { useLocale } from "@calcom/lib/hooks/useLocale";
import { userMetadata } from "@calcom/prisma/zod-utils";
import { trpc } from "@calcom/trpc/react";
import { Button } from "@calcom/ui/components/button";
import { showToast } from "@calcom/ui/components/toast";
import { revalidateSettingsAppearance } from "app/(use-page-wrapper)/settings/(settings-layout)/my-account/appearance/actions";
import { useRouter } from "next/navigation";
import type { ChangeEvent } from "react";
import { useRef, useState } from "react";

const MAX_LOGO_FILE_SIZE = 5 * 1024 * 1024;
const MAX_LOGO_WIDTH = 900;
const MAX_LOGO_HEIGHT = 400;

async function resizeLogoFile(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Failed to read logo file"));
    reader.readAsDataURL(file);
  });

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to load logo image"));
    img.src = dataUrl;
  });

  const scale = Math.min(1, MAX_LOGO_WIDTH / image.width, MAX_LOGO_HEIGHT / image.height);
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable");
  ctx.drawImage(image, 0, 0, width, height);

  return canvas.toDataURL(file.type === "image/jpeg" ? "image/jpeg" : "image/png", 0.9);
}

export function SiteLogoSettings({ metadata }: { metadata: unknown }) {
  const { t } = useLocale();
  const utils = trpc.useUtils();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parsedMetadata = userMetadata.safeParse(metadata);
  const initialLogo = parsedMetadata.success ? (parsedMetadata.data?.brandLogo ?? null) : null;
  const [logo, setLogo] = useState<string | null>(initialLogo);
  const [savedLogo, setSavedLogo] = useState<string | null>(initialLogo);
  const [isProcessing, setIsProcessing] = useState(false);

  const isDirty = logo !== savedLogo;

  const mutation = trpc.viewer.me.updateProfile.useMutation({
    onSuccess: async (data) => {
      await utils.viewer.me.invalidate();
      revalidateSettingsAppearance();
      const parsed = userMetadata.safeParse(data.metadata);
      const nextLogo = parsed.success ? (parsed.data?.brandLogo ?? null) : logo;
      setLogo(nextLogo);
      setSavedLogo(nextLogo);
      router.refresh();
      showToast(t("settings_updated_successfully"), "success");
    },
    onError: (error) => {
      showToast(error.message || t("error_updating_settings"), "error");
    },
  });

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      showToast(t("site_logo_upload_error"), "error");
      return;
    }
    if (file.size > MAX_LOGO_FILE_SIZE) {
      showToast(t("image_size_limit_exceed"), "error");
      return;
    }

    setIsProcessing(true);
    try {
      const resizedDataUrl = await resizeLogoFile(file);
      setLogo(resizedDataUrl);
    } catch {
      showToast(t("site_logo_upload_error"), "error");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <>
      <div className="border-subtle mt-6 flex items-center rounded-t-lg border p-6 text-sm">
        <div>
          <p className="text-default text-base font-semibold">{t("site_logo")}</p>
          <p className="text-default">{t("site_logo_description")}</p>
        </div>
      </div>
      <form
        className="mb-6"
        onSubmit={(event) => {
          event.preventDefault();
          mutation.mutate({ metadata: { brandLogo: logo } });
        }}>
        <div className="border-subtle flex flex-col gap-4 border-x px-6 py-8 sm:flex-row sm:items-center">
          <div className="border-subtle bg-default flex h-24 w-48 shrink-0 items-center justify-center overflow-hidden rounded-lg border p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {/* biome-ignore lint/performance/noImgElement: Site logo is served locally */}
            <img
              src={logo || "/api/logo"}
              alt={t("site_logo")}
              className="max-h-full max-w-full object-contain"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={handleFileChange}
            />
            <Button
              type="button"
              color="secondary"
              loading={isProcessing}
              disabled={isProcessing || mutation.isPending}
              onClick={() => fileInputRef.current?.click()}>
              {logo ? t("site_logo_change") : t("site_logo_upload")}
            </Button>
            {logo && (
              <Button
                type="button"
                color="minimal"
                disabled={isProcessing || mutation.isPending}
                onClick={() => setLogo(null)}>
                {t("site_logo_remove")}
              </Button>
            )}
            <Button
              type="submit"
              color="primary"
              loading={mutation.isPending}
              disabled={!isDirty || isProcessing || mutation.isPending}>
              {t("update")}
            </Button>
          </div>
        </div>
      </form>
    </>
  );
}
