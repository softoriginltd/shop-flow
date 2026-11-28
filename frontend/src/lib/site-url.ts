const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
const vercelProductionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();

export const siteUrl = configuredSiteUrl
  ? configuredSiteUrl.replace(/\/+$/, "")
  : vercelProductionHost
    ? `https://${vercelProductionHost.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`
    : "http://localhost:3000";
