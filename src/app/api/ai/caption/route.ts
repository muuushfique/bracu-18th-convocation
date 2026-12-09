import { NextRequest, NextResponse } from "next/server";
import { MOMENTS } from "@/lib/people";

const ALLOWED_MOMENTS = new Set<string>(MOMENTS);

interface CaptionPayload {
  imageUrl?: string;
  imageBase64?: string;
  mimeType?: string;
  personName?: string;
  isVideo?: boolean;
}

interface ParsedAiResult {
  caption: string;
  moment: string;
}

function parseJsonResponse(rawText: string): ParsedAiResult | null {
  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  try {
    const parsed = JSON.parse(cleaned) as {
      caption?: string;
      moment?: string;
    };
    const caption = (parsed.caption || "").trim();
    const moment =
      parsed.moment && ALLOWED_MOMENTS.has(parsed.moment)
        ? parsed.moment
        : "Ceremony";
    if (!caption) return null;
    return { caption, moment };
  } catch {
    // Fallback if model returned plain text
    const singleLine = cleaned.replace(/^["']|["']$/g, "").trim();
    if (!singleLine) return null;
    return { caption: singleLine.slice(0, 140), moment: "Ceremony" };
  }
}

async function fetchImageAsBase64(
  imageUrl: string
): Promise<{ base64: string; mimeType: string }> {
  const res = await fetch(imageUrl, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Could not fetch image (${res.status})`);
  }
  const contentType = res.headers.get("content-type") || "image/jpeg";
  const buffer = Buffer.from(await res.arrayBuffer());
  return {
    base64: buffer.toString("base64"),
    mimeType: contentType.split(";")[0] || "image/jpeg",
  };
}

export async function POST(request: NextRequest) {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  if (!geminiKey && !openaiKey) {
    return NextResponse.json(
      {
        error:
          "AI captioning is not configured yet. Add a free GEMINI_API_KEY (from aistudio.google.com) in Vercel Environment Variables.",
      },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as CaptionPayload;

    let base64 = body.imageBase64?.trim() || "";
    let mimeType = body.mimeType?.trim() || "image/jpeg";

    if (!base64 && body.imageUrl) {
      // Only allow fetching https Cloudinary URLs or same-origin URLs
      const url = new URL(body.imageUrl);
      if (url.protocol !== "https:" && url.protocol !== "http:") {
        return NextResponse.json(
          { error: "Invalid image URL." },
          { status: 400 }
        );
      }
      const fetched = await fetchImageAsBase64(body.imageUrl);
      base64 = fetched.base64;
      mimeType = fetched.mimeType;
    }

    if (!base64) {
      return NextResponse.json(
        { error: "Provide an image to caption." },
        { status: 400 }
      );
    }

    const personHint = body.personName
      ? `This ${body.isVideo ? "video frame" : "photograph"} is from ${body.personName}'s BRAC University 18th Convocation gallery.`
      : `This ${body.isVideo ? "video frame" : "photograph"} is from a BRAC University 18th Convocation gallery.`;

    const prompt = [
      personHint,
      `Look closely at the image and write a short, natural, editorial photography caption (6 to 15 words) that describes the actual scene, light, expression, or moment.`,
      `Keep it warm, authentic, and understated—like a Kinfolk or fine-art monograph caption. No hashtags, no emojis, no exclamation marks, and do not start with "A photo of" or "This image shows".`,
      `Also pick the single best matching moment tag from: Ceremony, Portraits, Candid, Cap Toss, Afterglow.`,
      `Return ONLY valid JSON: {"caption": "...", "moment": "..."}`,
    ].join(" ");

    let rawText = "";

    if (geminiKey) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        geminiKey
      )}`;

      const geminiRes = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inline_data: {
                    mime_type: mimeType,
                    data: base64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.6,
            responseMimeType: "application/json",
          },
        }),
      });

      if (!geminiRes.ok) {
        const errText = await geminiRes.text();
        console.error("Gemini API error:", errText);
        return NextResponse.json(
          { error: "Gemini vision request failed. Please try again." },
          { status: 502 }
        );
      }

      const geminiJson = (await geminiRes.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      rawText =
        geminiJson.candidates?.[0]?.content?.parts?.[0]?.text || "";
    } else if (openaiKey) {
      const openaiRes = await fetch(
        "https://api.openai.com/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${openaiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            response_format: { type: "json_object" },
            messages: [
              {
                role: "user",
                content: [
                  { type: "text", text: prompt },
                  {
                    type: "image_url",
                    image_url: {
                      url: `data:${mimeType};base64,${base64}`,
                    },
                  },
                ],
              },
            ],
            max_tokens: 120,
          }),
        }
      );

      if (!openaiRes.ok) {
        const errText = await openaiRes.text();
        console.error("OpenAI API error:", errText);
        return NextResponse.json(
          { error: "OpenAI vision request failed. Please try again." },
          { status: 502 }
        );
      }

      const openaiJson = (await openaiRes.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      rawText = openaiJson.choices?.[0]?.message?.content || "";
    }

    const parsed = parseJsonResponse(rawText);
    if (!parsed) {
      return NextResponse.json(
        { error: "Could not generate a caption for this frame." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      caption: parsed.caption,
      moment: parsed.moment,
    });
  } catch (error) {
    console.error("AI caption error:", error);
    return NextResponse.json(
      { error: "Unable to analyze this frame right now." },
      { status: 500 }
    );
  }
}
