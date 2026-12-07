import { NextRequest, NextResponse } from "next/server";
import {
  getCloudinaryClient,
  isCloudinaryConfigured,
  verifyPasscodeForPerson,
} from "@/lib/cloudinary";
import { isPersonSlug } from "@/lib/people";

export async function POST(request: NextRequest) {
  if (!isCloudinaryConfigured()) {
    return NextResponse.json(
      { error: "Cloudinary is not configured." },
      { status: 400 }
    );
  }

  try {
    const body = (await request.json()) as {
      personSlug?: string;
      caption?: string;
      moment?: string;
      passcode?: string;
    };

    if (!body.personSlug || !isPersonSlug(body.personSlug)) {
      return NextResponse.json(
        { error: "Invalid person route." },
        { status: 400 }
      );
    }

    if (!verifyPasscodeForPerson(body.personSlug, body.passcode)) {
      return NextResponse.json(
        { error: "Incorrect passcode for this chapter." },
        { status: 401 }
      );
    }

    const timestamp = Math.round(Date.now() / 1000);
    const folder = `convocation/${body.personSlug}`;
    const safeCaption = (body.caption || "").replace(/[|=]/g, " ").trim();
    const safeMoment = (body.moment || "Ceremony").replace(/[|=]/g, " ").trim();

    const contextParts = [
      `person=${body.personSlug}`,
      `moment=${safeMoment}`,
    ];
    if (safeCaption) {
      contextParts.push(`caption=${safeCaption}`);
    }
    const context = contextParts.join("|");
    const tags = `convocation,${body.personSlug}`;

    const paramsToSign = {
      context,
      folder,
      tags,
      timestamp,
    };

    const cloudinary = getCloudinaryClient();
    const signature = cloudinary.utils.api_sign_request(
      paramsToSign,
      process.env.CLOUDINARY_API_SECRET!
    );

    return NextResponse.json({
      signature,
      timestamp,
      folder,
      context,
      tags,
      apiKey: process.env.CLOUDINARY_API_KEY,
      cloudName: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
    });
  } catch (error) {
    console.error("Cloudinary sign error:", error);
    return NextResponse.json(
      { error: "Failed to generate upload signature." },
      { status: 500 }
    );
  }
}
