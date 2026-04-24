import { NextResponse } from "next/server";
import { answerPnlChat } from "@/modules/dashboard/pnl-chat";
import type { PolymarketWalletDashboardPayload } from "@/modules/shared/types";

type PnlChatRequest = {
  question?: string;
  snapshot?: PolymarketWalletDashboardPayload;
};

export async function POST(request: Request) {
  let body: PnlChatRequest;

  try {
    body = (await request.json()) as PnlChatRequest;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const question = body.question?.trim();
  const snapshot = body.snapshot;

  if (!question) {
    return NextResponse.json({ ok: false, error: "question is required" }, { status: 400 });
  }

  if (!snapshot?.requestedWallet || snapshot.source !== "polymarket") {
    return NextResponse.json({ ok: false, error: "wallet snapshot is required" }, { status: 400 });
  }

  const response = await answerPnlChat(question, snapshot);

  return NextResponse.json({
    ok: true,
    data: response,
  });
}
