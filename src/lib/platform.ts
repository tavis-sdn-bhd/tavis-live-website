import { links } from "./content";

export type Platform = "ios" | "android";

/** iPadOS reports itself as a Mac, so a touch Mac is an iPad. */
export function detectPlatform(ua: string, maxTouchPoints: number): Platform | null {
  if (/iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && maxTouchPoints > 1)) return "ios";
  if (/Android/.test(ua)) return "android";
  return null;
}

export const storeFor: Record<Platform, string> = { ios: links.appStore, android: links.googlePlay };
