import { NextResponse } from "next/server";
import { getDomeConfig } from "@/modules/ingestion/credentials";
import { getDomeWallet, getDomeWalletPnL, getDomePositions } from "@/modules/ingestion/dome";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const walletAddress = url.searchParams.get("wallet");

  const domeConfig = await getDomeConfig();

  if (!domeConfig) {
    return NextResponse.json({ connected: false, wallet: null, pnl: null, positions: null });
  }

  if (!walletAddress) {
    return NextResponse.json({
      connected: true,
      wallet: null,
      pnl: null,
      positions: null,
      message: "Pass ?wallet=0x... to fetch wallet data",
    });
  }

  try {
    const [wallet, pnl, positions] = await Promise.all([
      getDomeWallet(domeConfig, walletAddress),
      getDomeWalletPnL(domeConfig, walletAddress),
      getDomePositions(domeConfig, walletAddress),
    ]);

    return NextResponse.json({ connected: true, wallet, pnl, positions });
  } catch {
    return NextResponse.json({
      connected: true,
      wallet: null,
      pnl: null,
      positions: null,
      error: "Failed to fetch wallet data",
    });
  }
}
