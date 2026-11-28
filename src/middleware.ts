import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/auth-token";
import { verifySameOrigin } from "@/lib/security-edge";

const MUTATING_METHODS = new Set(["POST", "PATCH", "PUT", "DELETE"]);

function applySensitiveHeaders(
  response: NextResponse,
  pathname: string,
): NextResponse {
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/api/admin") ||
    pathname.startsWith("/api/bookings")
  ) {
    response.headers.set(
      "Cache-Control",
      "no-store, no-cache, must-revalidate, private",
    );
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }
  return response;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    MUTATING_METHODS.has(request.method) &&
    (pathname.startsWith("/api/admin") || pathname.startsWith("/api/bookings")) &&
    !verifySameOrigin(request)
  ) {
    return applySensitiveHeaders(
      NextResponse.json(
        {
          success: false,
          error: {
            code: "FORBIDDEN",
            message: "Запрос отклонён политикой безопасности источника",
          },
        },
        { status: 403 },
      ),
      pathname,
    );
  }

  if (
    pathname.startsWith("/api/admin/auth/login") ||
    pathname.startsWith("/api/admin/auth/logout")
  ) {
    return applySensitiveHeaders(NextResponse.next(), pathname);
  }

  if (pathname.startsWith("/api/admin")) {
    const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    const session = await verifyAdminSessionToken(token);
    if (!session) {
      return applySensitiveHeaders(
        NextResponse.json(
          {
            success: false,
            error: {
              code: "UNAUTHORIZED",
              message: "Требуется авторизация администратора",
            },
          },
          { status: 401 },
        ),
        pathname,
      );
    }
  }

  return applySensitiveHeaders(NextResponse.next(), pathname);
}

export const config = {
  matcher: ["/api/:path*", "/admin/:path*"],
};
