import { getServerSession } from "@calcom/features/auth/lib/getServerSession";
import { meRouter } from "@calcom/trpc/server/routers/viewer/me/_router";
import { buildLegacyRequest } from "@lib/buildLegacyCtx";
import { createRouterCaller } from "app/_trpc/context";
import { _generateMetadata } from "app/_utils";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import ServiceCategoriesView from "~/settings/my-account/service-categories-view";

export const generateMetadata = async () =>
  await _generateMetadata(
    (t) => t("service_categories"),
    (t) => t("service_categories_description"),
    undefined,
    undefined,
    "/settings/my-account/service-categories"
  );

const Page = async () => {
  const session = await getServerSession({ req: buildLegacyRequest(await headers(), await cookies()) });
  const userId = session?.user?.id;
  const redirectUrl = "/auth/login?callbackUrl=/settings/my-account/service-categories";

  if (!userId) {
    redirect(redirectUrl);
  }

  const meCaller = await createRouterCaller(meRouter);
  const user = await meCaller.get();

  if (!user) {
    redirect(redirectUrl);
  }

  return <ServiceCategoriesView user={user} />;
};

export default Page;
