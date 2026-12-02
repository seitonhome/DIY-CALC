import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";
import { updateSession } from "./lib/supabase/middleware";
import { classifyPath } from "./lib/route-guard";

const intlMiddleware = createMiddleware(routing);

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const kind = classifyPath(pathname);
  if (kind === "bad") return new NextResponse(null, { status: 400 });
  const isProtected = kind === "protected";
  const isAdmin = kind === "admin";

  if (isProtected || isAdmin) {
    const { supabaseResponse, user, supabase } = await updateSession(request);
    const locale = pathname.startsWith("/en") ? "en" : "es";

    if (!user) {
      const loginUrl = new URL(`/${locale}/login`, request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const { data: license } = await supabase
      .from("licenses")
      .select("status")
      .eq("user_id", user.id)
      .single();

    if (license?.status !== "active") {
      return NextResponse.redirect(new URL(`/${locale}/activate`, request.url));
    }

    return supabaseResponse;
  }

  return intlMiddleware(request);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
