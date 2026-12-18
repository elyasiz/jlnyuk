-- listmain!: daftar bersama dengan kode undangan.
-- Jalankan seluruh file ini di Supabase > SQL Editor. Aman dijalankan ulang.
--
-- Tabel tidak bisa diakses langsung (RLS aktif tanpa policy).
-- Semua akses lewat fungsi di bawah, dan setiap fungsi meminta kode grup.

create table if not exists public.lm_groups (
  code text primary key,
  created_at timestamptz not null default now()
);
create table if not exists public.lm_places (
  code text not null references public.lm_groups(code) on delete cascade,
  id text not null check (length(id) between 1 and 80),
  data jsonb not null check (pg_column_size(data) < 20000),
  updated_at timestamptz not null default now(),
  primary key (code, id)
);
create table if not exists public.lm_photos (
  code text not null references public.lm_groups(code) on delete cascade,
  id text not null check (length(id) between 1 and 80),
  data text not null check (length(data) < 6000000),
  primary key (code, id)
);

alter table public.lm_photos add column if not exists created_at timestamptz not null default now();

alter table public.lm_groups enable row level security;
alter table public.lm_places enable row level security;
alter table public.lm_photos enable row level security;

create or replace function public.lm_check(p_code text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.lm_groups where code = p_code) then
    raise exception 'GROUP_NOT_FOUND';
  end if;
end $$;

create or replace function public.lm_create_group() returns text
language plpgsql security definer set search_path = '' as $$
declare
  raw text := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
  new_code text := substr(raw, 1, 4) || '-' || substr(raw, 5, 4) || '-' || substr(raw, 9, 4);
begin
  insert into public.lm_groups (code) values (new_code);
  return new_code;
end $$;

create or replace function public.lm_list(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lm_check(p_code);
  -- satu array, agar tidak terpotong batas jumlah baris API
  return (select coalesce(jsonb_agg(data), '[]'::jsonb) from public.lm_places where code = p_code);
end $$;

create or replace function public.lm_save(p_code text, p_places jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lm_check(p_code);
  insert into public.lm_places as old (code, id, data)
    select p_code, e->>'id', e from jsonb_array_elements(p_places) e
  on conflict (code, id) do update set
    -- aplikasi versi lama tidak mengirim 'memories': jangan sampai fotonya terhapus
    data = excluded.data
           || case when not excluded.data ? 'memories' and old.data ? 'memories'
                   then jsonb_build_object('memories', old.data->'memories') else '{}'::jsonb end
           || case when not excluded.data ? 'invite' and old.data ? 'invite'
                   then jsonb_build_object('invite', old.data->'invite') else '{}'::jsonb end,
    updated_at = now();
  if (select count(*) from public.lm_places where code = p_code) > 2000 then
    raise exception 'GROUP_FULL';
  end if;
  -- buang foto yang sudah tidak dipakai. Yang baru diunggah dibiarkan dulu:
  -- tempatnya mungkin belum selesai disimpan oleh anggota lain.
  delete from public.lm_photos f where f.code = p_code
    and f.created_at < now() - interval '1 hour'
    and not exists (select 1 from public.lm_places p where p.code = p_code
                    and (p.data->>'photo_path' = f.id or coalesce(p.data->'memories', '[]'::jsonb) ? f.id));
end $$;

create or replace function public.lm_delete(p_code text, p_id text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  gone jsonb;
begin
  perform public.lm_check(p_code);
  delete from public.lm_places where code = p_code and id = p_id returning data into gone;
  delete from public.lm_photos f where f.code = p_code
    and (gone->>'photo_path' = f.id or coalesce(gone->'memories', '[]'::jsonb) ? f.id)
    and not exists (select 1 from public.lm_places p where p.code = p_code
                    and (p.data->>'photo_path' = f.id or coalesce(p.data->'memories', '[]'::jsonb) ? f.id));
end $$;

create or replace function public.lm_put_photo(p_code text, p_id text, p_data text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lm_check(p_code);
  if (select count(*) from public.lm_photos where code = p_code) >= 2000 then
    raise exception 'GROUP_FULL';
  end if;
  insert into public.lm_photos (code, id, data) values (p_code, p_id, p_data)
  on conflict (code, id) do nothing;
end $$;

create or replace function public.lm_get_photo(p_code text, p_id text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lm_check(p_code);
  return (select data from public.lm_photos where code = p_code and id = p_id);
end $$;

revoke all on function public.lm_check(text) from public, anon, authenticated;
grant execute on function
  public.lm_create_group(), public.lm_list(text), public.lm_save(text, jsonb),
  public.lm_delete(text, text), public.lm_put_photo(text, text, text), public.lm_get_photo(text, text)
  to anon, authenticated;
