create table if not exists public.wallet_analysis_snapshots (
  id uuid primary key,
  requested_wallet text not null,
  resolved_wallet text not null,
  window_start timestamptz not null,
  window_end timestamptz not null,
  snapshot jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_wallet_analysis_snapshots_wallet_created
  on public.wallet_analysis_snapshots (requested_wallet, created_at desc);

create index if not exists idx_wallet_analysis_snapshots_created_at
  on public.wallet_analysis_snapshots (created_at desc);
