import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse } from "next/server";

type GumroadEnvironment = CloudflareEnv & { GUMROAD_PRODUCT_ID?: string };
type GumroadPurchase = {
  product_id?: unknown;
  refunded?: unknown;
  disputed?: unknown;
  dispute_won?: unknown;
  chargebacked?: unknown;
  subscription_ended_at?: unknown;
  subscription_cancelled_at?: unknown;
  subscription_failed_at?: unknown;
};
type GumroadVerification = {
  success?: unknown;
  purchase?: GumroadPurchase;
};

function json(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function getProductId() {
  try {
    const productId = (getCloudflareContext().env as GumroadEnvironment).GUMROAD_PRODUCT_ID?.trim();
    if (productId) return productId;
  } catch {
    // Local Next.js development can use the server-only .env.local fallback below.
  }

  return process.env.GUMROAD_PRODUCT_ID?.trim() ?? "";
}

export async function POST(request: Request) {
  const productId = getProductId();
  if (!productId) {
    return json({ error: "Purchase verification is not configured yet. Please try again later." }, 503);
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 2_048) return json({ error: "License request is too large." }, 413);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Enter the license key from your Gumroad receipt." }, 400);
  }

  if (
    typeof body !== "object" || body === null || !("licenseKey" in body) ||
    typeof body.licenseKey !== "string" || body.licenseKey.trim().length < 8 ||
    body.licenseKey.trim().length > 256
  ) {
    return json({ error: "Enter a valid Gumroad license key." }, 400);
  }

  const form = new URLSearchParams({
    product_id: productId,
    license_key: body.licenseKey.trim(),
    increment_uses_count: "false",
  });

  try {
    const gumroadResponse = await fetch("https://api.gumroad.com/v2/licenses/verify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });
    const result = await gumroadResponse.json().catch(() => null) as GumroadVerification | null;

    if (gumroadResponse.status === 404 || (gumroadResponse.ok && result?.success !== true)) {
      return json({ valid: false });
    }
    if (!gumroadResponse.ok) {
      return json({ error: "Gumroad could not check the license right now. Please try again." }, 502);
    }

    const purchase = result?.purchase;
    const valid = Boolean(
      result?.success === true &&
      purchase &&
      purchase.product_id === productId &&
      purchase.refunded !== true &&
      purchase.chargebacked !== true &&
      (purchase.disputed !== true || purchase.dispute_won === true) &&
      !purchase.subscription_ended_at &&
      !purchase.subscription_cancelled_at &&
      !purchase.subscription_failed_at
    );

    return json({ valid });
  } catch {
    return json({ error: "Gumroad could not be reached. Check your connection and try again." }, 502);
  }
}
