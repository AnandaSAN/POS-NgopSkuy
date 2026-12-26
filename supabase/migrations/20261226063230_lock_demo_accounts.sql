-- Kata sandi akun demo terbuka untuk umum. Tanpa kunci ini, siapa pun yang
-- masuk bisa menggantinya lewat API dan membuat tombol demo tidak berfungsi.
alter table public.profiles
  add column is_locked boolean not null default false;

update public.profiles p set is_locked = true
from auth.users u
where u.id = p.id
  and u.email in ('kasir@ngopskuy.test', 'admin@ngopskuy.test');

create function private.reject_locked_account() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.profiles where id = old.id and is_locked) then
    raise exception 'Email dan kata sandi akun demo tidak bisa diubah.';
  end if;
  return new;
end $$;
revoke all on function private.reject_locked_account() from public;

-- Login tetap berjalan karena hanya mengubah kolom lain, misalnya waktu masuk.
create trigger reject_locked_account
  before update on auth.users for each row
  when (old.encrypted_password is distinct from new.encrypted_password
    or old.email is distinct from new.email
    or old.phone is distinct from new.phone
    or coalesce(old.email_change, '') <> coalesce(new.email_change, '')
    or coalesce(old.phone_change, '') <> coalesce(new.phone_change, ''))
  execute function private.reject_locked_account();
