-- Schema for the quests table.
-- Run in the Supabase dashboard: SQL Editor -> New query -> Run.

create type quest_status as enum ('open', 'claimed', 'completed');
create type quest_difficulty as enum ('easy', 'medium', 'hard');

create table quests (
  id           bigint generated always as identity primary key,
  title        text not null check (char_length(title) between 1 and 100),
  description  text check (char_length(description) <= 500),
  difficulty   quest_difficulty not null default 'easy',
  reward_gold  integer not null default 0 check (reward_gold >= 0),
  status       quest_status not null default 'open',
  claimed_by   text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Keeps updated_at honest on every UPDATE without the API having to set it.
create function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger quests_set_updated_at
  before update on quests
  for each row execute function set_updated_at();

-- The API uses the service key, which bypasses RLS. Enabling RLS with no
-- policies means the public anon key cannot read or write this table at all.
alter table quests enable row level security;

insert into quests (title, description, difficulty, reward_gold) values
  ('Clear the cellar rats', 'The tavern cellar is overrun.', 'easy', 25),
  ('Escort the merchant caravan', 'Three days to Highmarket.', 'medium', 120),
  ('Slay the marsh drake', 'Bring proof.', 'hard', 500);
