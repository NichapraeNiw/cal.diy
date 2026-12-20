import prisma from "@calcom/prisma";
import { EventTypeMetaDataSchema } from "@calcom/prisma/zod-utils";
import type { Params } from "app/_types";
import { defaultResponderForAppDir } from "app/api/defaultResponderForAppDir";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { z } from "zod";

const querySchema = z.object({
  id: z.coerce.number().int().positive(),
});

const dataUrlSchema = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/;

async function handler(_req: NextRequest, { params }: { params: Promise<Params> }) {
  const result = querySchema.safeParse(await params);
  if (!result.success) {
    return NextResponse.json({ message: "VALIDATION_ERROR" }, { status: 400 });
  }

  const eventType = await prisma.eventType.findUnique({
    where: { id: result.data.id },
    select: { metadata: true },
  });

  if (!eventType) {
    return new NextResponse(null, { status: 404 });
  }

  const parsedMetadata = EventTypeMetaDataSchema.safeParse(eventType.metadata);
  const image = parsedMetadata.success ? parsedMetadata.data?.eventTypeImage : null;
  const match = image?.match(dataUrlSchema);
  if (!match) {
    return new NextResponse(null, { status: 404 });
  }

  const [, contentType, base64] = match;
  const imageBuffer = Buffer.from(base64, "base64");

  return new NextResponse(imageBuffer, {
    headers: {
      "Content-Type": contentType,
      "Content-Length": imageBuffer.length.toString(),
      "Cache-Control": "no-store",
    },
    status: 200,
  });
}

export const GET = defaultResponderForAppDir(handler);
