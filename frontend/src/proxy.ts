import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const djangoBaseUrl = (
    process.env.DJANGO_API_URL || "http://127.0.0.1:8000/api"
  ).replace(/\/+$/, "");

  const apiPath = request.nextUrl.pathname
    .replace(/^\/backend-api\/?/, "")
    .replace(/\/?$/, "/");

  const targetUrl = new URL(
    `${djangoBaseUrl}/${apiPath}${request.nextUrl.search}`,
  );

  return NextResponse.rewrite(targetUrl);
}

export const config = {
  matcher: "/backend-api/:path*",
};
