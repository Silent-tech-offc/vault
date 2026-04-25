-- Silent Tech Musify schema
-- Tracks (cached metadata), favorites, playlists, playlist_tracks, history, recent_searches

create table if not exists public.tracks (
  id text primary key,           -- youtube videoId
  title text not null,
  artist text,
  thumbnail text,
  duration_sec int,
  created_at timestamptz default now()
);

alter table public.tracks enable row level security;

-- Tracks table is shared metadata cache. Anyone authenticated can read; anyone authenticated can upsert.
drop policy if exists "tracks_select_all" on public.tracks;
create policy "tracks_select_all" on public.tracks for select using (true);
drop policy if exists "tracks_insert_authed" on public.tracks;
create policy "tracks_insert_authed" on public.tracks for insert with check (auth.uid() is not null);
drop policy if exists "tracks_update_authed" on public.tracks;
create policy "tracks_update_authed" on public.tracks for update using (auth.uid() is not null);

-- Favorites
create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  track_id text not null references public.tracks(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, track_id)
);

alter table public.favorites enable row level security;
drop policy if exists "favorites_select_own" on public.favorites;
create policy "favorites_select_own" on public.favorites for select using (auth.uid() = user_id);
drop policy if exists "favorites_insert_own" on public.favorites;
create policy "favorites_insert_own" on public.favorites for insert with check (auth.uid() = user_id);
drop policy if exists "favorites_delete_own" on public.favorites;
create policy "favorites_delete_own" on public.favorites for delete using (auth.uid() = user_id);

-- Playlists
create table if not exists public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  cover text,
  created_at timestamptz default now()
);

alter table public.playlists enable row level security;
drop policy if exists "playlists_select_own" on public.playlists;
create policy "playlists_select_own" on public.playlists for select using (auth.uid() = user_id);
drop policy if exists "playlists_insert_own" on public.playlists;
create policy "playlists_insert_own" on public.playlists for insert with check (auth.uid() = user_id);
drop policy if exists "playlists_update_own" on public.playlists;
create policy "playlists_update_own" on public.playlists for update using (auth.uid() = user_id);
drop policy if exists "playlists_delete_own" on public.playlists;
create policy "playlists_delete_own" on public.playlists for delete using (auth.uid() = user_id);

-- Playlist tracks (junction)
create table if not exists public.playlist_tracks (
  playlist_id uuid not null references public.playlists(id) on delete cascade,
  track_id text not null references public.tracks(id) on delete cascade,
  position int not null default 0,
  added_at timestamptz default now(),
  primary key (playlist_id, track_id)
);

alter table public.playlist_tracks enable row level security;
drop policy if exists "pt_select_own" on public.playlist_tracks;
create policy "pt_select_own" on public.playlist_tracks for select using (
  exists (select 1 from public.playlists p where p.id = playlist_id and p.user_id = auth.uid())
);
drop policy if exists "pt_insert_own" on public.playlist_tracks;
create policy "pt_insert_own" on public.playlist_tracks for insert with check (
  exists (select 1 from public.playlists p where p.id = playlist_id and p.user_id = auth.uid())
);
drop policy if exists "pt_delete_own" on public.playlist_tracks;
create policy "pt_delete_own" on public.playlist_tracks for delete using (
  exists (select 1 from public.playlists p where p.id = playlist_id and p.user_id = auth.uid())
);

-- Recently played history
create table if not exists public.history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  track_id text not null references public.tracks(id) on delete cascade,
  played_at timestamptz default now()
);

alter table public.history enable row level security;
drop policy if exists "history_select_own" on public.history;
create policy "history_select_own" on public.history for select using (auth.uid() = user_id);
drop policy if exists "history_insert_own" on public.history;
create policy "history_insert_own" on public.history for insert with check (auth.uid() = user_id);
drop policy if exists "history_delete_own" on public.history;
create policy "history_delete_own" on public.history for delete using (auth.uid() = user_id);

create index if not exists history_user_played_idx on public.history(user_id, played_at desc);

-- Recent searches
create table if not exists public.recent_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  query text not null,
  created_at timestamptz default now()
);

alter table public.recent_searches enable row level security;
drop policy if exists "rs_select_own" on public.recent_searches;
create policy "rs_select_own" on public.recent_searches for select using (auth.uid() = user_id);
drop policy if exists "rs_insert_own" on public.recent_searches;
create policy "rs_insert_own" on public.recent_searches for insert with check (auth.uid() = user_id);
drop policy if exists "rs_delete_own" on public.recent_searches;
create policy "rs_delete_own" on public.recent_searches for delete using (auth.uid() = user_id);

create index if not exists rs_user_created_idx on public.recent_searches(user_id, created_at desc);
