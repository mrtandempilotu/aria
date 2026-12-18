-- Aria — kredi harcama / iade fonksiyonları.
-- Yalnızca sunucu (service role) çağırır; tarayıcıdan çağrılamaz.

-- Krediyi atomik olarak düşer. Bakiye yetmezse 'insufficient_credits' hatası verir.
-- Aynı kullanıcının eşzamanlı iki isteği birbirini bekler (advisory lock), bakiye eksiye düşmez.
create or replace function public.spend_credits(p_owner uuid, p_amount int, p_reason text)
returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_balance int;
begin
  if p_amount <= 0 then
    raise exception 'invalid_amount';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_owner::text, 0));
  select coalesce(sum(delta), 0)::int into v_balance from public.credit_ledger where owner_id = p_owner;
  if v_balance < p_amount then
    raise exception 'insufficient_credits';
  end if;
  insert into public.credit_ledger (owner_id, delta, reason) values (p_owner, -p_amount, p_reason);
  return v_balance - p_amount;
end;
$$;

-- Başarısız üretimde krediyi geri verir.
create or replace function public.refund_credits(p_owner uuid, p_amount int, p_reason text default 'refund')
returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_balance int;
begin
  if p_amount <= 0 then
    raise exception 'invalid_amount';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_owner::text, 0));
  insert into public.credit_ledger (owner_id, delta, reason) values (p_owner, p_amount, p_reason);
  select coalesce(sum(delta), 0)::int into v_balance from public.credit_ledger where owner_id = p_owner;
  return v_balance;
end;
$$;

revoke all on function public.spend_credits(uuid, int, text) from public, anon, authenticated;
revoke all on function public.refund_credits(uuid, int, text) from public, anon, authenticated;
grant execute on function public.spend_credits(uuid, int, text) to service_role;
grant execute on function public.refund_credits(uuid, int, text) to service_role;
