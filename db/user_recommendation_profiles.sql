-- Supabase table for recommendation onboarding profile.
create table if not exists public.user_recommendation_profiles (
  user_id text primary key,
  preferred_categories text[] not null default '{}',
  risk_level text not null check (risk_level in ('low', 'medium', 'high')),
  horizon text not null check (horizon in ('short', 'medium', 'long')),
  updated_at timestamptz not null default now()
);

create index if not exists idx_user_recommendation_profiles_updated_at
  on public.user_recommendation_profiles (updated_at desc);

create or replace function public.set_user_recommendation_profiles_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_user_recommendation_profiles_updated_at
  on public.user_recommendation_profiles;

create trigger trg_user_recommendation_profiles_updated_at
before update on public.user_recommendation_profiles
for each row
execute procedure public.set_user_recommendation_profiles_updated_at();
