import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import {
  getPasscodeMap,
  getRecoveryEmailAddress,
  isPasscodeRequired,
  isRecoveryEmailConfigured,
} from "@/lib/cloudinary";
import { isPersonSlug, PEOPLE_MAP } from "@/lib/people";

// Simple per-instance cooldown (60 seconds) to prevent email spam
let lastSentAt = 0;
const COOLDOWN_MS = 60_000;

export async function POST(request: NextRequest) {
  if (!isPasscodeRequired()) {
    return NextResponse.json(
      { error: "Passcodes are not currently enabled." },
      { status: 400 }
    );
  }

  const now = Date.now();
  if (now - lastSentAt < COOLDOWN_MS) {
    const waitSec = Math.ceil((COOLDOWN_MS - (now - lastSentAt)) / 1000);
    return NextResponse.json(
      {
        error: `A recovery email was just sent. Please wait ${waitSec}s before trying again.`,
      },
      { status: 429 }
    );
  }

  if (!isRecoveryEmailConfigured()) {
    return NextResponse.json(
      {
        error:
          "Email delivery is not configured yet. Add RESEND_API_KEY or GMAIL_USER + GMAIL_APP_PASSWORD in Vercel Environment Variables.",
      },
      { status: 503 }
    );
  }

  let requestedChapter = "Convocation Archive";
  try {
    const body = (await request.json()) as { personSlug?: string };
    if (body.personSlug && isPersonSlug(body.personSlug)) {
      requestedChapter = `${PEOPLE_MAP[body.personSlug].name}'s Chapter`;
    }
  } catch {
    // body optional
  }

  const toEmail = getRecoveryEmailAddress();
  const map = getPasscodeMap();

  const subject = `Convocation Archive Passcodes (${requestedChapter})`;
  const textBody = [
    `Hi Mushfique,`,
    ``,
    `Here are your BRACU 18th Convocation Archive passcodes (requested from ${requestedChapter}):`,
    ``,
    `• Mushfique (Master — unlocks all chapters): ${map.mushfique || "(not set)"}`,
    `• Towfiq: ${map.towfiq || "(not set)"}`,
    `• Nilima: ${map.nilima || "(not set)"}`,
    `• Nuhin: ${map.nuhin || "(not set)"}`,
    ``,
    `Live site: https://convocation-archive.vercel.app`,
  ].join("\n");

  const htmlBody = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #171614; background: #F6F4EF; padding: 32px; border-radius: 8px; max-width: 520px;">
      <p style="font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase; color: #6E6A63; margin: 0 0 8px;">BRACU 18th Convocation Archive</p>
      <h2 style="font-weight: 400; margin: 0 0 16px;">Your Archive Passcodes</h2>
      <p style="font-size: 14px; color: #4A4741; line-height: 1.6; margin: 0 0 20px;">
        Passcode reminder requested from <strong>${requestedChapter}</strong>:
      </p>
      <table style="width: 100%; border-collapse: collapse; background: #FCFBF8; border: 1px solid rgba(23,22,20,0.08); border-radius: 6px;">
        <tr>
          <td style="padding: 10px 14px; border-bottom: 1px solid rgba(23,22,20,0.06); font-size: 13px;"><strong>Mushfique</strong> <span style="color:#6E6A63;">(Master Bypass)</span></td>
          <td style="padding: 10px 14px; border-bottom: 1px solid rgba(23,22,20,0.06); font-family: monospace; font-size: 13px; text-align: right;">${map.mushfique || "—"}</td>
        </tr>
        <tr>
          <td style="padding: 10px 14px; border-bottom: 1px solid rgba(23,22,20,0.06); font-size: 13px;">Towfiq</td>
          <td style="padding: 10px 14px; border-bottom: 1px solid rgba(23,22,20,0.06); font-family: monospace; font-size: 13px; text-align: right;">${map.towfiq || "—"}</td>
        </tr>
        <tr>
          <td style="padding: 10px 14px; border-bottom: 1px solid rgba(23,22,20,0.06); font-size: 13px;">Nilima</td>
          <td style="padding: 10px 14px; border-bottom: 1px solid rgba(23,22,20,0.06); font-family: monospace; font-size: 13px; text-align: right;">${map.nilima || "—"}</td>
        </tr>
        <tr>
          <td style="padding: 10px 14px; font-size: 13px;">Nuhin</td>
          <td style="padding: 10px 14px; font-family: monospace; font-size: 13px; text-align: right;">${map.nuhin || "—"}</td>
        </tr>
      </table>
      <p style="font-size: 12px; color: #6E6A63; margin: 20px 0 0;">
        <a href="https://convocation-archive.vercel.app" style="color: #171614;">convocation-archive.vercel.app</a>
      </p>
    </div>
  `;

  try {
    const resendApiKey = process.env.RESEND_API_KEY?.trim();
    if (resendApiKey) {
      const fromAddress =
        process.env.RESEND_FROM?.trim() ||
        "Convocation Archive <onboarding@resend.dev>";

      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [toEmail],
          subject,
          text: textBody,
          html: htmlBody,
        }),
      });

      if (!res.ok) {
        const errBody = await res.text();
        console.error("Resend error:", errBody);
        return NextResponse.json(
          { error: "Failed to send recovery email via Resend." },
          { status: 502 }
        );
      }
    } else {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: process.env.GMAIL_USER?.trim(),
          pass: process.env.GMAIL_APP_PASSWORD?.trim(),
        },
      });

      await transporter.sendMail({
        from: `"Convocation Archive" <${process.env.GMAIL_USER?.trim()}>`,
        to: toEmail,
        subject,
        text: textBody,
        html: htmlBody,
      });
    }

    lastSentAt = now;
    return NextResponse.json({
      ok: true,
      message: `Passcode reminder sent to ${toEmail}.`,
    });
  } catch (error) {
    console.error("Recovery email error:", error);
    return NextResponse.json(
      { error: "Unable to send recovery email right now." },
      { status: 500 }
    );
  }
}
