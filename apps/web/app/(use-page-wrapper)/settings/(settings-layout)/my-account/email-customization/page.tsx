import { createRouterCaller } from "app/_trpc/context";
import { _generateMetadata } from "app/_utils";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { getServerSession } from "@calcom/features/auth/lib/getServerSession";
import { meRouter } from "@calcom/trpc/server/routers/viewer/me/_router";

import { buildLegacyRequest } from "@lib/buildLegacyCtx";

import EmailCustomizationView from "~/settings/my-account/email-customization-view";

export const generateMetadata = async () =>
  await _generateMetadata(
    (t) => t("email_customization"),
    (t) => t("email_customization_description"),
    undefined,
    undefined,
    "/settings/my-account/email-customization"
  );

const Page = async () => {
  const session = await getServerSession({ req: buildLegacyRequest(await headers(), await cookies()) });
  const userId = session?.user?.id;
  const redirectUrl = "/auth/login?callbackUrl=/settings/my-account/email-customization";

  if (!userId) {
    redirect(redirectUrl);
  }

  const meCaller = await createRouterCaller(meRouter);
  const user = await meCaller.get();

  if (!user) {
    redirect(redirectUrl);
  }

  return <EmailCustomizationView user={user} />;
};

export default Page;
