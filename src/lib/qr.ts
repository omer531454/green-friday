import { publicEnv, isProductionSiteUrl } from "@/lib/env";

/** The QR target is always /meedoen on the configured site URL (falls back to request origin as a preview). */
export function qrTarget(requestOrigin: string) {
  const base = publicEnv.siteUrl || requestOrigin;
  return { url: `${base}/meedoen`, isProduction: isProductionSiteUrl(publicEnv.siteUrl) };
}
