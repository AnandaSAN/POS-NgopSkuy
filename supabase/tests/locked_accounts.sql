-- Uji kunci akun demo. Jalankan setelah kedua akun demo dikunci.
-- Selalu berakhir dengan kesalahan yang disengaja supaya semua perubahan batal:
-- "SEMUA UJI LOLOS" berarti berhasil, pesan lain berarti gagal.
do $$
declare
  akun uuid;
  perubahan text;
  n integer;
begin
  assert (select count(*) from public.profiles where is_locked) = 2, 'akun demo belum terkunci';
  for akun in select id from public.profiles where is_locked loop
    foreach perubahan in array array['encrypted_password = ''x''',
      'email = ''x@x.test''', 'email_change = ''x@x.test''', 'phone = ''1''',
      'phone_change = ''1'''] loop
      begin
        execute format('update auth.users set %s where id = %L', perubahan, akun);
        assert false, 'bisa diubah: ' || perubahan;
      exception when raise_exception then assert sqlerrm like '%akun demo%', sqlerrm;
      end;
    end loop;
    update auth.users set last_sign_in_at = now() where id = akun;

    set local role authenticated;
    perform set_config('request.jwt.claims', json_build_object('sub', akun)::text, true);
    begin
      update public.profiles set is_locked = false;
      assert false, 'pengunjung membuka kunci';
    exception when insufficient_privilege then null;
    end;
    reset role;
  end loop;

  akun := gen_random_uuid();
  insert into auth.users (id) values (akun);
  insert into public.profiles values (akun, 'K', 'kasir');
  update auth.users set encrypted_password = 'x' where id = akun;
  get diagnostics n = row_count;
  assert n = 1, 'akun biasa ikut terkunci';

  raise exception 'SEMUA UJI LOLOS';
end $$;
