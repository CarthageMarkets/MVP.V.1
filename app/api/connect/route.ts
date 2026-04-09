import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { encodeCredentials } from "@/modules/ingestion/credentials";
import { testDomeConnection } from "@/modules/ingestion/dome";

const DOME_COOKIE = "cm_dome_key";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export async function POST(request: Request) {
  const body = await request.json();
  const { action } = body as { action: string };

  const jar = await cookies();

  // Disconnect
  if (action === "disconnect") {
    jar.delete(DOME_COOKIE);
    return NextResponse.json({ ok: true, connected: false });
  }

  // Connect
  if (action === "connect") {
    const { apiKey } = body as { apiKey: string };

    if (!apiKey || apiKey.trim().length === 0) {
      return NextResponse.json(
        { ok: false, error: "API key is required" },
        { status: 400 }
      );
    }

    const config = { apiKey: apiKey.trim() };
    const connected = await testDomeConnection(config);

    if (!connected) {
      return NextResponse.json(
        { ok: false, error: "Could not connect with this API key. Check your Dome API key and try again." },
        { status: 401 }
      );
    }

    jar.set(DOME_COOKIE, encodeCredentials(config), {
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
