import { apiOk } from "@/lib/api-response";
import { ADMIN_COOKIE_NAME } from "@/lib/auth";
import { isHttpsRequest } from "@/lib/security-edge";

export async function POST(request: Request) {
  const response = apiOk({ loggedOut: true });
  response.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(request),
    path: "/",
    maxAge: 0,
  });
  return response;
}
