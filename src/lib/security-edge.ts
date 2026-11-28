function normalizeHost(host: string | null): string | null {
  if (!host) return null;
  const first = host.split(",")[0]?.trim().toLowerCase();
  return first || null;
}

export function verifySameOrigin(request: Request): boolean {
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite === "cross-site") {
    return false;
  }

  let fallbackHost = "";
  try {
    fallbackHost = new URL(request.url).host.toLowerCase();
  } catch {
    fallbackHost = "";
  }

  const expectedHost =
    normalizeHost(request.headers.get("x-forwarded-host")) ||
    normalizeHost(request.headers.get("host")) ||
    fallbackHost;

  if (!expectedHost) {
    return false;
  }

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host.toLowerCase() === expectedHost;
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).host.toLowerCase() === expectedHost;
    } catch {
      return false;
    }
  }

  return true;
}

export function isHttpsRequest(request: Request): boolean {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) {
    return proto.split(",")[0]?.trim().toLowerCase() === "https";
  }
  return request.url.startsWith("https://") || Boolean(process.env.VERCEL);
}
