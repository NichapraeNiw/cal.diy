import prisma from "@calcom/prisma";
import { userMetadata } from "@calcom/prisma/zod-utils";

/**
 * The site logo is stored on a profile's metadata so it can be configured from Appearance settings.
 * The first configured logo (preferring admins) is used as the site-wide brand logo.
 */
export async function getCustomBrandLogo(): Promise<string | null> {
  try {
    const adminUsers = await prisma.user.findMany({
      where: { role: "ADMIN" },
      select: { metadata: true },
      orderBy: { id: "asc" },
      take: 20,
    });

    const findLogo = (users: { metadata: unknown }[]) => {
      for (const user of users) {
        const parsed = userMetadata.safeParse(user.metadata);
        if (parsed.success && parsed.data?.brandLogo) {
          return parsed.data.brandLogo;
        }
      }
      return null;
    };

    const adminLogo = findLogo(adminUsers);
    if (adminLogo) return adminLogo;

    const fallbackUsers = await prisma.user.findMany({
      select: { metadata: true },
      orderBy: { id: "asc" },
      take: 50,
    });
    return findLogo(fallbackUsers);
  } catch {
    return null;
  }
}
