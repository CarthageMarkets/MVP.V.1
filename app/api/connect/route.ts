import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { encodeCredentials } from "@/modules/ingestion/credentials";
import { testKalshiConnection } from "@/modules/ingestion/kalshi";
import { testPolymarketConnection } from "@/modules/ingestion/polymarket";

const KALSHI_COOKIE = "cm_kalshi_creds";
const POLY_COOKIE = "cm_poly_creds";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export async function POST(request: Request) {
  const body = await request.json();
  const { platform, action } = body as { platform: string; action: string };

  const jar = await cookies();

  // Disconnect
  if (action === "disconnect") {
    if (platform === "kalshi") {
      jar.delete(KALSHI_COOKIE);
    } else if (platform === "polymarket") {
      jar.delete(POLY_COOKIE);
    }
    return NextResponse.json({ ok: true, connected: false });
  }

  // Connect Kalshi
  if (platform === "kalshi" && action === "connect") {
    const { apiKey, privateKey } = body as { apiKey: string; privateKey: string };

    if (!apiKey || !privateKey) {
      return NextResponse.json(
        { ok: false, error: "API key and private key are required" },
        { status: 400 }
      );
    }

    const creds = { apiKey, privateKey };
    const connected = await testKalshiConnection(creds);

    if (!connected) {
      return NextResponse.json(
        { ok: false, error: "Could not connect to Kalshi. Check your credentials." },
        { status: 401 }
      );
    }

    jar.set(KALSHI_COOKIE, encodeCredentials(creds), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: COOKIE_MAX_AGE,
      path: "/",
    });

    return NextResponse.json({ ok: true, connected: true });
  }

  // Connect Polymarket
  if (platform === "polymarket" && action === "connect") {
    const { apiKey, secret, passphrase } = body as {
      apiKey: string;
      secret: string;
      passphrase: string;
    };

    if (!apiKey || !secret || !passphrase) {
      return NextResponse.json(
        { ok: false, error: "API key, secret, and passphrase are required" },
        { status: 400 }
      );
    }

    const creds = { apiKey, secret, passphrase };
    const connected = await testPolymarketConnection(creds);

    if (!connected) {
      return NextResponse.json(
        { ok: false, error: "Could not connect to Polymarket. Check your credentials." },
        { status: 401 }
      );
    }

    jar.set(POLY_COOKIE, encodeCredentials(creds), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: COOKIE_MAX_AGE,
      path: "/",
    });

    return NextResponse.json({ ok: true, connected: true });
  }

  return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
}
