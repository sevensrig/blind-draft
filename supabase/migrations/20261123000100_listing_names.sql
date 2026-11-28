-- The rooms browser names who's in each room, in seat order, so a row reads like
-- people waiting rather than a bare category. This reverses the "2/4, never
-- names" call in group_lobbies, at the user's request: names are already
-- shown to anyone who joins, and every one passed the join-time slur check.

alter table public_room_listings add column player_names text[] not null default '{}';

create or replace function seated_names(p_room_id uuid)
returns text[]
language sql
stable
set search_path = public
as $$
	select coalesce(array_agg(name order by seat), '{}')
	from room_players
	where room_id = p_room_id;
$$;

create or replace function sync_public_room_listing()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
	if new.visibility = 'public' and new.status = 'open' then
		insert into public_room_listings
			(room_id, category_label, variant_label, budget, slots, max_players, player_names, created_at)
		values
			(new.id, new.category_label, new.variant_label, new.budget, new.slots, new.max_players,
				seated_names(new.id), new.created_at)
		on conflict (room_id) do update
			set category_label = excluded.category_label,
				variant_label = excluded.variant_label,
				budget = excluded.budget,
				slots = excluded.slots,
				max_players = excluded.max_players,
				player_names = excluded.player_names;
	else
		delete from public_room_listings where room_id = new.id;
	end if;
	return new;
end;
$$;

-- The room row is written before anyone sits down, so the names follow the seats:
-- a join, a leave, a rename or a reshuffle.
create or replace function sync_listing_names()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
	v_room uuid := coalesce(new.room_id, old.room_id);
begin
	update public_room_listings set player_names = seated_names(v_room) where room_id = v_room;
	return null;
end;
$$;

create trigger room_players_sync_listing_names
	after insert or update of name, seat or delete on room_players
	for each row execute function sync_listing_names();

update public_room_listings set player_names = seated_names(room_id);

revoke execute on function seated_names(uuid) from anon, authenticated, public;
revoke execute on function sync_listing_names() from anon, authenticated, public;
