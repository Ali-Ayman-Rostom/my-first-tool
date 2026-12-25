import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getUserMock = vi.fn();
const createServerClientMock = vi.fn(() => ({
  auth: {
    getUser: getUserMock,
  },
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: (...args: unknown[]) =>
    createServerClientMock(...(args as [])),
}));

import { updateSession } from "./proxy";

describe("updateSession proxy", () => {
  const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const originalKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";
    getUserMock.mockReset();
    createServerClientMock.mockClear();
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalKey;
  });

  it("redirects unauthenticated requests without calling Supabase when no auth cookies exist", async () => {
    const request = new NextRequest("http://localhost:3000/my-events");
    const response = await updateSession(request);

    expect(createServerClientMock).not.toHaveBeenCalled();
    expect(getUserMock).not.toHaveBeenCalled();
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/login?next=%2Fmy-events"
    );
  });

  it("allows /login without calling Supabase when no auth cookies exist", async () => {
    const request = new NextRequest("http://localhost:3000/login");
    const response = await updateSession(request);

    expect(createServerClientMock).not.toHaveBeenCalled();
    expect(getUserMock).not.toHaveBeenCalled();
    expect(response.status).toBe(200);
  });

  it("clears stale auth cookies and redirects once to /login when getUser returns 403", async () => {
    getUserMock.mockResolvedValue({
      data: { user: null },
      error: { message: "Session from session_id claim in JWT does not exist", status: 403 },
    });

    const request = new NextRequest("http://localhost:3000/", {
      headers: {
        cookie:
          "sb-demo-auth-token.0=stale-part-0; sb-demo-auth-token.1=stale-part-1; theme=dark",
      },
    });
    const response = await updateSession(request);

    expect(getUserMock).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost:3000/login");
    expect(response.cookies.get("sb-demo-auth-token.0")?.value).toBe("");
    expect(response.cookies.get("sb-demo-auth-token.0")?.maxAge).toBe(0);
    expect(response.cookies.get("sb-demo-auth-token.1")?.value).toBe("");
    expect(response.cookies.get("sb-demo-auth-token.1")?.maxAge).toBe(0);
    expect(response.cookies.get("theme")).toBeUndefined();
  });

  it("clears stale auth cookies on /login without redirecting when getUser returns 403", async () => {
    getUserMock.mockResolvedValue({
      data: { user: null },
      error: { message: "Forbidden", status: 403 },
    });

    const request = new NextRequest("http://localhost:3000/login", {
      headers: {
        cookie: "sb-demo-auth-token=stale-token",
      },
    });
    const response = await updateSession(request);

    expect(getUserMock).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(response.cookies.get("sb-demo-auth-token")?.value).toBe("");
    expect(response.cookies.get("sb-demo-auth-token")?.maxAge).toBe(0);
  });

  it("redirects authenticated users away from /login to /", async () => {
    getUserMock.mockResolvedValue({
      data: { user: { id: "user-1", email: "student@eui.edu.eg" } },
      error: null,
    });

    const request = new NextRequest("http://localhost:3000/login", {
      headers: {
        cookie: "sb-demo-auth-token=valid-token",
      },
    });
    const response = await updateSession(request);

    expect(getUserMock).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost:3000/");
  });
});
