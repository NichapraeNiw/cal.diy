import { getServerSession } from "@calcom/features/auth/lib/getServerSession";
import { meRouter } from "@calcom/trpc/server/routers/viewer/me/_router";
import { buildLegacyRequest } from "@lib/buildLegacyCtx";
import { createRouterCaller } from "app/_trpc/context";
import { _generateMetadata } from "app/_utils";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import PolicyView from "~/settings/my-account/policy-view";

export const generateMetadata = async () =>
  await _generateMetadata(
    (t) => t("policy_customization"),
    (t) => t("policy_customization_description"),
    undefined,
    undefined,
    "/settings/my-account/policy"
  );

const Page = async () => {
  const session = await getServerSession({ req: buildLegacyRequest(await headers(), await cookies()) });
  const userId = session?.user?.id;
  const redirectUrl = "/auth/login?callbackUrl=/settings/my-account/policy";

  if (!userId) {
    redirect(redirectUrl);
  }

  const meCaller = await createRouterCaller(meRouter);
  const user = await meCaller.get();

  if (!user) {
    redirect(redirectUrl);
  }

  return <PolicyView user={user} />;
};

export default Page;
