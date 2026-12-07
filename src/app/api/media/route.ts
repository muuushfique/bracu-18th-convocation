import { NextRequest, NextResponse } from "next/server";
import {
  getCloudinaryClient,
  isCloudinaryConfigured,
  isPasscodeRequired,
  verifyPasscodeForPerson,
} from "@/lib/cloudinary";
import { isPersonSlug, type MediaItem, type PersonSlug } from "@/lib/people";

interface CloudinaryResource {
  public_id: string;
  secure_url: string;
  resource_type: "image" | "video" | string;
  width?: number;
  height?: number;
  created_at: string;
  folder?: string;
  asset_folder?: string;
  context?: {
    custom?: {
      caption?: string;
      moment?: string;
      person?: string;
    };
    caption?: string;
    moment?: string;
    person?: string;
  };
  tags?: string[];
}

function buildThumbnailUrl(resource: CloudinaryResource): string {
  if (resource.resource_type === "video") {
    return resource.secure_url
      .replace("/video/upload/", "/video/upload/so_1,f_jpg,q_auto,w_900/")
      .replace(/\.[a-zA-Z0-9]+$/, ".jpg");
  }
  return resource.secure_url.replace(
    "/image/upload/",
    "/image/upload/f_auto,q_auto,w_1200/"
  );
}

function normalizeResource(
  resource: CloudinaryResource,
  fallbackSlug: PersonSlug
): MediaItem {
  const custom = resource.context?.custom ?? resource.context;
  const personFromContext = custom?.person;
  const personSlug: PersonSlug =
    personFromContext && isPersonSlug(personFromContext)
      ? personFromContext
      : fallbackSlug;

  return {
    id: resource.public_id,
    publicId: resource.public_id,
    personSlug,
    url: resource.secure_url,
    thumbnailUrl: buildThumbnailUrl(resource),
    resourceType: resource.resource_type === "video" ? "video" : "image",
    width: resource.width || 1200,
    height: resource.height || 1500,
    caption: custom?.caption || undefined,
    moment: custom?.moment || undefined,
    createdAt: resource.created_at,
    source: "cloudinary",
  };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const personParam = searchParams.get("person");

  if (personParam && !isPersonSlug(personParam)) {
    return NextResponse.json({ error: "Unknown person" }, { status: 400 });
  }

  const configured = isCloudinaryConfigured();
  const passcodeRequired = isPasscodeRequired();

  if (!configured) {
    return NextResponse.json({
      configured: false,
      passcodeRequired,
      items: [] as MediaItem[],
    });
  }

  try {
    const cloudinary = getCloudinaryClient();
    const expression = personParam
      ? `tags=${personParam} AND tags=convocation`
      : `tags=convocation`;

    const result = (await cloudinary.search
      .expression(expression)
      .with_field("context")
      .with_field("tags")
      .sort_by("created_at", "desc")
      .max_results(120)
      .execute()) as { resources?: CloudinaryResource[] };

    const resources = result.resources || [];
    const items = resources.map((res) => {
      const folderName = res.asset_folder || res.folder || "";
      const folderSlug = folderName.split("/").pop() || "";
      const tagSlug = (res.tags || []).find((t) => isPersonSlug(t));
      const resolvedSlug: PersonSlug =
        personParam && isPersonSlug(personParam)
          ? personParam
          : tagSlug && isPersonSlug(tagSlug)
            ? tagSlug
            : isPersonSlug(folderSlug)
              ? folderSlug
              : "mushfique";
      return normalizeResource(res, resolvedSlug);
    });

    return NextResponse.json({
      configured: true,
      passcodeRequired,
      items,
    });
  } catch (error) {
    console.error("Cloudinary list error:", error);
    return NextResponse.json(
      {
        configured: true,
        passcodeRequired,
        items: [] as MediaItem[],
        error: "Unable to fetch media from Cloudinary.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  if (!isCloudinaryConfigured()) {
    return NextResponse.json(
      { error: "Cloudinary is not configured." },
      { status: 400 }
    );
  }

  try {
    const body = (await request.json()) as {
      publicId?: string;
      resourceType?: "image" | "video";
      personSlug?: string;
      caption?: string;
      moment?: string;
      passcode?: string;
    };

    const targetSlug =
      body.personSlug && isPersonSlug(body.personSlug)
        ? body.personSlug
        : "mushfique";

    if (!verifyPasscodeForPerson(targetSlug, body.passcode)) {
      return NextResponse.json(
        { error: "Incorrect passcode for this chapter." },
        { status: 401 }
      );
    }

    if (!body.publicId) {
      return NextResponse.json(
        { error: "Missing publicId." },
        { status: 400 }
      );
    }

    const safeCaption = (body.caption || "").replace(/[|=]/g, " ").trim();
    const safeMoment =
      (body.moment || "Ceremony").replace(/[|=]/g, " ").trim() || "Ceremony";

    const contextParts = [
      `person=${targetSlug}`,
      `moment=${safeMoment}`,
      `caption=${safeCaption}`,
    ];
    const context = contextParts.join("|");

    const cloudinary = getCloudinaryClient();
    await cloudinary.uploader.explicit(body.publicId, {
      type: "upload",
      resource_type: body.resourceType === "video" ? "video" : "image",
      context,
    });

    return NextResponse.json({
      ok: true,
      caption: safeCaption || undefined,
      moment: safeMoment,
    });
  } catch (error) {
    console.error("Cloudinary update error:", error);
    return NextResponse.json(
      { error: "Failed to update frame details." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!isCloudinaryConfigured()) {
    return NextResponse.json(
      { error: "Cloudinary is not configured." },
      { status: 400 }
    );
  }

  try {
    const body = (await request.json()) as {
      publicId?: string;
      resourceType?: "image" | "video";
      personSlug?: string;
      passcode?: string;
    };

    const targetSlug =
      body.personSlug && isPersonSlug(body.personSlug)
        ? body.personSlug
        : "mushfique";

    if (!verifyPasscodeForPerson(targetSlug, body.passcode)) {
      return NextResponse.json(
        { error: "Incorrect passcode for this chapter." },
        { status: 401 }
      );
    }

    if (!body.publicId) {
      return NextResponse.json(
        { error: "Missing publicId." },
        { status: 400 }
      );
    }

    const cloudinary = getCloudinaryClient();
    await cloudinary.uploader.destroy(body.publicId, {
      resource_type: body.resourceType === "video" ? "video" : "image",
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Cloudinary delete error:", error);
    return NextResponse.json(
      { error: "Failed to delete asset." },
      { status: 500 }
    );
  }
}
