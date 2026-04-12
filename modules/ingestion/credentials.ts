export type ConnectionStatus = {
  kalshi: boolean;
  polymarket: boolean;
};

export async function getConnectionStatus(): Promise<ConnectionStatus> {
  return {
    kalshi: false,
    polymarket: true,
  };
}
