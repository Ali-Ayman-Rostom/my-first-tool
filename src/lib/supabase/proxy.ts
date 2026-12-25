import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const AUTH_ROUTES = ["/login", "/signup"];
const SUPABASE_AUTH_COOKIE_PATTERN = /^sb-[a-z0-9-]+-auth-token(?:\.\d+)?$/i;

function isAuthRoute(pathname: string): boolean {
  return AUTH_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

function getSupabaseAuthCookieNames(request: NextRequest): string[] {
  return request.cookies
    .getAll()
    .map((cookie) => cookie.name)
    .filter((name) => SUPABASE_AUTH_COOKIE_PATTERN.test(name));
}

function clearSupabaseAuthCookies(
  cookieNames: string[],
  response: NextResponse
): void {
  for (const name of cookieNames) {
    response.cookies.set(name, "", {
      path: "/",
      maxAge: 0,
    });
  }
}

function copyCookies(source: NextResponse, target: NextResponse): void {
  source.cookies.getAll().forEach((cookie) => {
    target.cookies.set(cookie);
  });
}

function buildLoginRedirect(request: NextRequest, pathname: string): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  if (pathname !== "/") {
    url.searchParams.set("next", pathname);
  }
  return NextResponse.redirect(url);
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return supabaseResponse;
  }

  const { pathname } = request.nextUrl;
  const authCookieNames = getSupabaseAuthCookieNames(request);

  // Fast path: no Supabase auth cookies present, so avoid calling /auth/v1/user
  if (authCookieNames.length === 0) {
    if (!isAuthRoute(pathname) && !pathname.startsWith("/auth")) {
      return buildLoginRedirect(request, pathname);
    }
    return supabaseResponse;
  }

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
        Object.entries(headers).forEach(([key, value]) =>
          supabaseResponse.headers.set(key, value)
        );
      },
    },
  });

  // Verify the session against Supabase Auth (getClaims only checks JWT locally
  // and misses revoked/403 sessions, which would cause a / <-> /login redirect loop).
  let user = null;
  let hasInvalidSession = false;

  try {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      hasInvalidSession = true;
    } else {
      user = data.user;
    }
  } catch {
    hasInvalidSession = true;
  }

  if (!user) {
    if (!isAuthRoute(pathname) && !pathname.startsWith("/auth")) {
      const redirectResponse = buildLoginRedirect(request, pathname);
      copyCookies(supabaseResponse, redirectResponse);
      if (hasInvalidSession) {
        clearSupabaseAuthCookies(authCookieNames, redirectResponse);
      }
      return redirectResponse;
    }

    if (hasInvalidSession) {
      clearSupabaseAuthCookies(authCookieNames, supabaseResponse);
    }
    return supabaseResponse;
  }

  if (isAuthRoute(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    const redirectResponse = NextResponse.redirect(url);
    copyCookies(supabaseResponse, redirectResponse);
    return redirectResponse;
  }

  return supabaseResponse;
}
