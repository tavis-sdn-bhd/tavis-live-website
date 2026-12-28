"use client";

import { detectPlatform, storeFor } from "./platform";
import { useClientValue } from "./use-client-value";

/** The visitor's phone platform, or null on desktop and during SSR. */
export function usePlatform() {
  return useClientValue(() => detectPlatform(navigator.userAgent, navigator.maxTouchPoints), null);
}

/** Where a "Get Tavis" button should go: straight to this phone's store, else the download section. */
export function useStoreLink(fallback = "#download") {
  const platform = usePlatform();
  return platform ? storeFor[platform] : fallback;
}
