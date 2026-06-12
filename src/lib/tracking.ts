import crypto from "crypto";
import { env, getAppUrl } from "@/lib/env";

/**
 * Opaque, tamper-resistant tokens for open / click / unsubscribe links.
 * payload is base64url JSON + an HMAC signature.
 */
function sign(data: string): string {
  return crypto
    .createHmac("sha256", env.trackingSecret)
    .update(data)
    .digest("base64url")
    .slice(0, 16);
}

export function encodeToken(payload: Record<string, string>): string {
  const json = JSON.stringify(payload);
  const data = Buffer.from(json).toString("base64url");
  return `${data}.${sign(data)}`;
}

export function decodeToken<T = Record<string, string>>(token: string): T | null {
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  if (sign(data) !== sig) return null;
  try {
    return JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function openPixelUrl(leadId: string, stepId: string): string {
  const token = encodeToken({ l: leadId, s: stepId });
  return `${getAppUrl()}/api/track/open/${token}`;
}

export function clickUrl(leadId: string, stepId: string, destination: string): string {
  const token = encodeToken({ l: leadId, s: stepId });
  return `${getAppUrl()}/api/track/click/${token}?u=${encodeURIComponent(destination)}`;
}

export function unsubscribeUrl(leadId: string, userId: string, email: string): string {
  const token = encodeToken({ l: leadId, u: userId, e: email });
  return `${getAppUrl()}/api/unsubscribe/${token}`;
}

const HREF_RE = /href=["'](https?:\/\/[^"']+)["']/gi;

/** Rewrite all links in an HTML body to go through the click tracker. */
export function wrapLinks(html: string, leadId: string, stepId: string): string {
  return html.replace(HREF_RE, (_m, url: string) => {
    // Don't double-wrap the unsubscribe / tracking links.
    if (url.includes("/api/track/") || url.includes("/api/unsubscribe/")) {
      return `href="${url}"`;
    }
    return `href="${clickUrl(leadId, stepId, url)}"`;
  });
}

export function trackingPixelTag(leadId: string, stepId: string): string {
  return `<img src="${openPixelUrl(leadId, stepId)}" width="1" height="1" alt="" style="display:none" />`;
}
