-- Display names: shown in chats; @username stays the unique handle. Already applied.
alter table public.profiles add column if not exists display_name text;
alter table public.profiles drop constraint if exists profiles_display_name_len;
alter table public.profiles add constraint profiles_display_name_len check (display_name is null or char_length(btrim(display_name)) between 1 and 32);
