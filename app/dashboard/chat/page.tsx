import { Header } from "@/components/ui/header";
import { PnlChatStandalone } from "@/components/ui/pnl-chat";
import { normalizeWalletAddress } from "@/modules/edge/contracts";

export default async function DashboardChatPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const walletParam =
    typeof params.walletAddress === "string"
      ? params.walletAddress
      : typeof params.userId === "string"
        ? params.userId
        : "";
  const walletAddress = normalizeWalletAddress(walletParam);

  return (
    <>
      <Header activeView="dashboard" walletAddress={walletAddress} />
      <PnlChatStandalone initialWalletAddress={walletParam} />
    </>
  );
}
