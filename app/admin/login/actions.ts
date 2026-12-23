
"use server";

import { cookies, headers } from "next/headers";
import { createAdminSessionToken } from "@/lib/admin/auth";
import { supabaseAdmin } from "@/lib/supabase-admin";

async function getRateLimitKey(ip: string) {
  const secret = process.env.ADMIN_SESSION_SECRET;

  if (!secret) {
    throw new Error("ADMIN_SESSION_SECRET is not configured.");
  }

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(ip)
  );

  return Array.from(new Uint8Array(signature))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function login(
  prevState: { error: string },
  formData: FormData
) {
  const username = formData.get("username");
  const password = formData.get("password");

  const requestHeaders = await headers();

const forwardedFor = requestHeaders.get("x-forwarded-for");
const cloudflareIp = requestHeaders.get("cf-connecting-ip");
const realIp = requestHeaders.get("x-real-ip");

const ip =
  cloudflareIp?.trim() ||
  forwardedFor?.split(",")[0]?.trim() ||
  realIp?.trim() ||
  (process.env.NODE_ENV === "development" ? "127.0.0.1" : null);

if (!ip) {
  return { error: "Unable to verify your connection. Please try again." };
}

  let rateLimitKey: string;

  try {
    rateLimitKey = await getRateLimitKey(ip);
  } catch {
    return { error: "Login is temporarily unavailable. Please try again." };
  }

  // Check whether this IP has reached its failed-login limit.
  const { data: limitData, error: limitError } =
    await supabaseAdmin.rpc("check_admin_login_rate_limit", {
      p_key: rateLimitKey,
    });

  if (limitError || !limitData || !limitData[0]) {
    return { error: "Login is temporarily unavailable. Please try again." };
  }

  if (!limitData[0].allowed) {
    return {
      error: "Too many failed attempts. Please try again in 15 minutes.",
    };
  }

  // Validate credentials.
  if (
    typeof username !== "string" ||
    typeof password !== "string" ||
    username !== process.env.ADMIN_USERNAME ||
    password !== process.env.ADMIN_PASSWORD
  ) {
    const { error: recordError } = await supabaseAdmin.rpc(
      "record_admin_login_failure",
      { p_key: rateLimitKey }
    );

    if (recordError) {
      return { error: "Login is temporarily unavailable. Please try again." };
    }

    return { error: "Invalid username or password." };
  }

  // Clear failed attempts after successful authentication.
  await supabaseAdmin.rpc("reset_admin_login_rate_limit", {
    p_key: rateLimitKey,
  });

  const cookieStore = await cookies();
  const sessionToken = await createAdminSessionToken();

  cookieStore.set("admin-session", sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24,
  });

  return {
    error: "",
    success: true,
  };
}
