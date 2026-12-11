-- KasbonKu - initial schema
-- Jalankan melalui Supabase SQL Editor atau migration runner.
-- Semua nominal disimpan sebagai bigint Rupiah (tanpa desimal).

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'transaction_status') then
    create type public.transaction_status as enum ('belum_lunas', 'sebagian', 'lunas');
  end if;
  if not exists (select 1 from pg_type where typname = 'payment_method') then
    create type public.payment_method as enum ('tunai', 'transfer', 'lainnya');
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Utility trigger: updated_at
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles (1 akun = 1 usaha)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  business_name text not null default 'Usaha Saya'
    check (char_length(btrim(business_name)) between 1 and 120),
  owner_name text check (owner_name is null or char_length(owner_name) <= 120),
  phone text check (phone is null or char_length(phone) <= 30),
  address text check (address is null or char_length(address) <= 500),
  invoice_prefix text not null default 'INV'
    check (invoice_prefix ~ '^[A-Z0-9]{2,8}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- customers (soft delete / arsip)
-- ---------------------------------------------------------------------------
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  phone text check (phone is null or char_length(phone) <= 30),
  address text check (address is null or char_length(address) <= 500),
  notes text check (notes is null or char_length(notes) <= 1000),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger customers_set_updated_at
before update on public.customers
for each row execute function public.set_updated_at();

create index customers_user_active_idx
  on public.customers (user_id, archived_at);
create index customers_name_trgm_idx
  on public.customers using gin (name gin_trgm_ops);
create index customers_phone_idx
  on public.customers (user_id, phone);

-- ---------------------------------------------------------------------------
-- transactions (kasbon)
-- ---------------------------------------------------------------------------
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete restrict,
  idempotency_key uuid not null,
  transaction_date date not null default (now() at time zone 'Asia/Jakarta')::date,
  due_date date,
  subtotal bigint not null check (subtotal > 0),
  discount bigint not null default 0 check (discount >= 0),
  total bigint not null check (total > 0),
  paid_amount bigint not null default 0 check (paid_amount >= 0),
  status public.transaction_status not null default 'belum_lunas',
  notes text check (notes is null or char_length(notes) <= 1000),
  voided_at timestamptz,
  void_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint transactions_total_matches_subtotal check (total = subtotal - discount),
  constraint transactions_discount_less_than_subtotal check (discount < subtotal),
  constraint transactions_paid_not_over_total check (paid_amount <= total),
  constraint transactions_due_after_issue check (due_date is null or due_date >= transaction_date),
  constraint transactions_user_idempotency_unique unique (user_id, idempotency_key)
);

create trigger transactions_set_updated_at
before update on public.transactions
for each row execute function public.set_updated_at();

create index transactions_user_date_idx
  on public.transactions (user_id, transaction_date desc, created_at desc);
create index transactions_user_status_idx
  on public.transactions (user_id, status)
  where voided_at is null;
create index transactions_customer_idx
  on public.transactions (user_id, customer_id);
create index transactions_active_idx
  on public.transactions (user_id, voided_at);

-- ---------------------------------------------------------------------------
-- transaction_items
-- ---------------------------------------------------------------------------
create table public.transaction_items (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  description text not null check (char_length(btrim(description)) between 1 and 160),
  quantity numeric(12, 2) not null check (quantity > 0),
  unit_price bigint not null check (unit_price > 0),
  line_total bigint not null check (line_total > 0),
  position integer not null default 0
);

create index transaction_items_transaction_idx
  on public.transaction_items (transaction_id, position);
create index transaction_items_user_idx
  on public.transaction_items (user_id);

-- ---------------------------------------------------------------------------
-- invoices (snapshot dokumen, 1:1 dengan transaksi)
-- ---------------------------------------------------------------------------
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  transaction_id uuid not null unique references public.transactions (id) on delete cascade,
  invoice_number text not null,
  issue_date date not null,
  due_date date,
  business_name text not null,
  business_address text,
  business_phone text,
  customer_name text not null,
  customer_phone text,
  customer_address text,
  notes text,
  subtotal bigint not null check (subtotal > 0),
  discount bigint not null default 0 check (discount >= 0),
  total bigint not null check (total > 0),
  created_at timestamptz not null default now(),
  constraint invoices_user_number_unique unique (user_id, invoice_number),
  constraint invoices_total_matches_subtotal check (total = subtotal - discount)
);

create index invoices_user_date_idx
  on public.invoices (user_id, issue_date desc);
create index invoices_number_trgm_idx
  on public.invoices using gin (invoice_number gin_trgm_ops);

-- ---------------------------------------------------------------------------
-- invoice_items (snapshot item)
-- ---------------------------------------------------------------------------
create table public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  description text not null,
  quantity numeric(12, 2) not null check (quantity > 0),
  unit_price bigint not null check (unit_price > 0),
  line_total bigint not null check (line_total > 0),
  position integer not null default 0
);

create index invoice_items_invoice_idx
  on public.invoice_items (invoice_id, position);
create index invoice_items_user_idx
  on public.invoice_items (user_id);

-- ---------------------------------------------------------------------------
-- payments (mendukung pembayaran sebagian, void/audit)
-- ---------------------------------------------------------------------------
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  transaction_id uuid not null references public.transactions (id) on delete cascade,
  amount bigint not null check (amount > 0),
  method public.payment_method not null default 'tunai',
  paid_at date not null default (now() at time zone 'Asia/Jakarta')::date,
  note text check (note is null or char_length(note) <= 500),
  client_request_id uuid not null,
  voided_at timestamptz,
  void_reason text,
  created_at timestamptz not null default now(),
  constraint payments_user_request_unique unique (user_id, client_request_id)
);

create index payments_transaction_idx
  on public.payments (transaction_id, created_at);
create index payments_user_paid_idx
  on public.payments (user_id, paid_at desc);

-- ---------------------------------------------------------------------------
-- invoice_sequences (nomor invoice per user/periode)
-- ---------------------------------------------------------------------------
create table public.invoice_sequences (
  user_id uuid not null references auth.users (id) on delete cascade,
  period text not null check (period ~ '^[0-9]{6}$'),
  last_number integer not null default 0 check (last_number >= 0),
  primary key (user_id, period)
);

-- ---------------------------------------------------------------------------
-- audit_logs
-- ---------------------------------------------------------------------------
create table public.audit_logs (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index audit_logs_user_created_idx
  on public.audit_logs (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Profile otomatis saat user mendaftar
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, business_name, owner_name)
  values (
    new.id,
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'business_name'), ''), 'Usaha Saya'),
    nullif(btrim(new.raw_user_meta_data ->> 'owner_name'), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Backfill untuk user yang sudah ada saat migrasi dijalankan.
insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Nomor invoice atomik: PREFIX-YYYYMM-0001
-- ---------------------------------------------------------------------------
create or replace function public.next_invoice_number(p_user_id uuid, p_date date)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_period text;
  v_sequence integer;
  v_prefix text;
begin
  if auth.uid() is null or auth.uid() <> p_user_id then
    raise exception 'Akses ditolak.' using errcode = '42501';
  end if;

  v_period := to_char(p_date, 'YYYYMM');

  insert into public.invoice_sequences (user_id, period, last_number)
  values (p_user_id, v_period, 1)
  on conflict (user_id, period)
  do update set last_number = public.invoice_sequences.last_number + 1
  returning last_number into v_sequence;

  select invoice_prefix into v_prefix
  from public.profiles
  where id = p_user_id;

  return coalesce(v_prefix, 'INV') || '-' || v_period || '-' || lpad(v_sequence::text, 4, '0');
end;
$$;

-- ---------------------------------------------------------------------------
-- Trigger: batas pembayaran & sinkronisasi status transaksi
-- ---------------------------------------------------------------------------
create or replace function public.check_payment_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total bigint;
  v_user_id uuid;
  v_voided_at timestamptz;
  v_paid bigint;
begin
  select total, user_id, voided_at
  into v_total, v_user_id, v_voided_at
  from public.transactions
  where id = new.transaction_id
  for update;

  if v_total is null then
    raise exception 'Transaksi tidak ditemukan.' using errcode = 'P0002';
  end if;

  if v_voided_at is not null then
    raise exception 'Transaksi sudah dibatalkan.' using errcode = 'P0001';
  end if;

  if v_user_id <> new.user_id then
    raise exception 'Akses ditolak.' using errcode = '42501';
  end if;

  select coalesce(sum(amount), 0)
  into v_paid
  from public.payments
  where transaction_id = new.transaction_id
    and voided_at is null;

  if v_paid + new.amount > v_total then
    raise exception 'Pembayaran melebihi sisa utang.' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

create trigger payments_check_limit
before insert on public.payments
for each row execute function public.check_payment_limit();

create or replace function public.recalculate_transaction_payment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_transaction_id uuid;
  v_paid bigint;
  v_total bigint;
  v_status public.transaction_status;
begin
  v_transaction_id := coalesce(new.transaction_id, old.transaction_id);

  select coalesce(sum(amount), 0)
  into v_paid
  from public.payments
  where transaction_id = v_transaction_id
    and voided_at is null;

  select total into v_total
  from public.transactions
  where id = v_transaction_id;

  if v_total is null then
    return null;
  end if;

  v_status := case
    when v_paid <= 0 then 'belum_lunas'::public.transaction_status
    when v_paid >= v_total then 'lunas'::public.transaction_status
    else 'sebagian'::public.transaction_status
  end;

  update public.transactions
  set paid_amount = v_paid,
      status = v_status
  where id = v_transaction_id;

  return null;
end;
$$;

create trigger payments_recalculate
after insert or update of amount, voided_at or delete on public.payments
for each row execute function public.recalculate_transaction_payment();

-- ---------------------------------------------------------------------------
-- RPC: create_transaction (atomik + idempotent)
-- ---------------------------------------------------------------------------
create or replace function public.create_transaction(
  p_customer_id uuid,
  p_transaction_date date,
  p_due_date date,
  p_discount bigint,
  p_notes text,
  p_items jsonb,
  p_idempotency_key uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_customer public.customers%rowtype;
  v_profile public.profiles%rowtype;
  v_existing record;
  v_item record;
  v_item_json jsonb;
  v_qty numeric(12, 2);
  v_price bigint;
  v_line bigint;
  v_subtotal bigint := 0;
  v_total bigint;
  v_position integer := 0;
  v_transaction_id uuid;
  v_invoice_id uuid;
  v_invoice_number text;
  v_item_count integer;
begin
  if v_user_id is null then
    raise exception 'Anda harus masuk.' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text || p_idempotency_key::text, 0));

  select t.id, i.id as invoice_id, i.invoice_number
  into v_existing
  from public.transactions t
  join public.invoices i on i.transaction_id = t.id
  where t.user_id = v_user_id
    and t.idempotency_key = p_idempotency_key;

  if found then
    return jsonb_build_object(
      'transaction_id', v_existing.id,
      'invoice_id', v_existing.invoice_id,
      'invoice_number', v_existing.invoice_number,
      'idempotent', true
    );
  end if;

  if p_transaction_date is null then
    raise exception 'Tanggal transaksi wajib diisi.' using errcode = '22023';
  end if;

  if p_due_date is not null and p_due_date < p_transaction_date then
    raise exception 'Jatuh tempo tidak boleh sebelum tanggal transaksi.' using errcode = '22023';
  end if;

  if p_discount is null or p_discount < 0 then
    raise exception 'Diskon tidak valid.' using errcode = '22023';
  end if;

  select * into v_customer
  from public.customers
  where id = p_customer_id
    and user_id = v_user_id
    and archived_at is null;

  if not found then
    raise exception 'Pelanggan tidak ditemukan.' using errcode = 'P0002';
  end if;

  select * into v_profile from public.profiles where id = v_user_id;
  if not found then
    raise exception 'Profil usaha tidak ditemukan.' using errcode = 'P0002';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Item transaksi tidak valid.' using errcode = '22023';
  end if;

  v_item_count := jsonb_array_length(p_items);
  if v_item_count < 1 or v_item_count > 50 then
    raise exception 'Jumlah item harus antara 1 dan 50.' using errcode = '22023';
  end if;

  for v_item_json in select value from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item_json ->> 'quantity')::numeric;
    v_price := (v_item_json ->> 'unit_price')::bigint;

    if btrim(coalesce(v_item_json ->> 'description', '')) = '' or char_length(v_item_json ->> 'description') > 160 then
      raise exception 'Deskripsi item tidak valid.' using errcode = '22023';
    end if;

    if v_qty is null or v_qty <= 0 or v_qty > 1000000 then
      raise exception 'Jumlah item tidak valid.' using errcode = '22023';
    end if;

    if v_price is null or v_price <= 0 or v_price > 1000000000000 then
      raise exception 'Harga satuan tidak valid.' using errcode = '22023';
    end if;

    v_line := round(v_qty * v_price)::bigint;
    if v_line <= 0 then
      raise exception 'Subtotal item tidak valid.' using errcode = '22023';
    end if;

    v_subtotal := v_subtotal + v_line;
  end loop;

  if p_discount >= v_subtotal then
    raise exception 'Diskon harus lebih kecil dari subtotal.' using errcode = '22023';
  end if;

  v_total := v_subtotal - p_discount;
  if v_total <= 0 then
    raise exception 'Total transaksi harus lebih dari nol.' using errcode = '22023';
  end if;

  v_invoice_number := public.next_invoice_number(v_user_id, p_transaction_date);

  insert into public.transactions (
    user_id, customer_id, idempotency_key, transaction_date, due_date,
    subtotal, discount, total, status, notes
  )
  values (
    v_user_id, p_customer_id, p_idempotency_key, p_transaction_date, p_due_date,
    v_subtotal, p_discount, v_total, 'belum_lunas', nullif(btrim(p_notes), '')
  )
  returning id into v_transaction_id;

  for v_item_json in select value from jsonb_array_elements(p_items)
  loop
    v_position := v_position + 1;
    v_qty := (v_item_json ->> 'quantity')::numeric;
    v_price := (v_item_json ->> 'unit_price')::bigint;
    v_line := round(v_qty * v_price)::bigint;

    insert into public.transaction_items (
      transaction_id, user_id, description, quantity, unit_price, line_total, position
    )
    values (
      v_transaction_id, v_user_id, btrim(v_item_json ->> 'description'),
      v_qty, v_price, v_line, v_position
    );
  end loop;

  insert into public.invoices (
    user_id, transaction_id, invoice_number, issue_date, due_date,
    business_name, business_address, business_phone,
    customer_name, customer_phone, customer_address,
    notes, subtotal, discount, total
  )
  values (
    v_user_id, v_transaction_id, v_invoice_number, p_transaction_date, p_due_date,
    v_profile.business_name, v_profile.address, v_profile.phone,
    v_customer.name, v_customer.phone, v_customer.address,
    nullif(btrim(p_notes), ''), v_subtotal, p_discount, v_total
  )
  returning id into v_invoice_id;

  insert into public.invoice_items (
    invoice_id, user_id, description, quantity, unit_price, line_total, position
  )
  select v_invoice_id, v_user_id, description, quantity, unit_price, line_total, position
  from public.transaction_items
  where transaction_id = v_transaction_id;

  insert into public.audit_logs (user_id, action, entity_type, entity_id, metadata)
  values (
    v_user_id, 'transaction.created', 'transaction', v_transaction_id,
    jsonb_build_object('invoice_number', v_invoice_number, 'total', v_total)
  );

  return jsonb_build_object(
    'transaction_id', v_transaction_id,
    'invoice_id', v_invoice_id,
    'invoice_number', v_invoice_number,
    'idempotent', false
  );
exception
  when unique_violation then
    -- Dua request identik berjalan bersamaan: kembalikan hasil yang sudah ada.
    select t.id, i.id as invoice_id, i.invoice_number
    into v_existing
    from public.transactions t
    join public.invoices i on i.transaction_id = t.id
    where t.user_id = v_user_id
      and t.idempotency_key = p_idempotency_key;

    if found then
      return jsonb_build_object(
        'transaction_id', v_existing.id,
        'invoice_id', v_existing.invoice_id,
        'invoice_number', v_existing.invoice_number,
        'idempotent', true
      );
    end if;
    raise;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: record_payment (atomik + idempotent + anti-overpayment)
-- ---------------------------------------------------------------------------
create or replace function public.record_payment(
  p_transaction_id uuid,
  p_amount bigint,
  p_method public.payment_method,
  p_paid_at date,
  p_note text,
  p_client_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_transaction public.transactions%rowtype;
  v_existing public.payments%rowtype;
  v_payment_id uuid;
  v_remaining bigint;
begin
  if v_user_id is null then
    raise exception 'Anda harus masuk.' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text || p_client_request_id::text, 0));

  select * into v_existing
  from public.payments
  where user_id = v_user_id
    and client_request_id = p_client_request_id;

  if found then
    return jsonb_build_object(
      'payment_id', v_existing.id,
      'paid_amount', (select paid_amount from public.transactions where id = v_existing.transaction_id),
      'status', (select status from public.transactions where id = v_existing.transaction_id),
      'remaining', (select total - paid_amount from public.transactions where id = v_existing.transaction_id),
      'idempotent', true
    );
  end if;

  select * into v_transaction
  from public.transactions
  where id = p_transaction_id
    and user_id = v_user_id
  for update;

  if not found then
    raise exception 'Transaksi tidak ditemukan.' using errcode = 'P0002';
  end if;

  if v_transaction.voided_at is not null then
    raise exception 'Transaksi sudah dibatalkan.' using errcode = 'P0001';
  end if;

  if p_amount is null or p_amount <= 0 then
    raise exception 'Nominal pembayaran harus lebih dari nol.' using errcode = '22023';
  end if;

  if p_method is null then
    raise exception 'Metode pembayaran wajib diisi.' using errcode = '22023';
  end if;

  if p_paid_at is null then
    raise exception 'Tanggal pembayaran wajib diisi.' using errcode = '22023';
  end if;

  v_remaining := v_transaction.total - v_transaction.paid_amount;
  if p_amount > v_remaining then
    raise exception 'Pembayaran melebihi sisa utang.' using errcode = 'P0001';
  end if;

  insert into public.payments (
    user_id, transaction_id, amount, method, paid_at, note, client_request_id
  )
  values (
    v_user_id, p_transaction_id, p_amount, p_method, p_paid_at,
    nullif(btrim(p_note), ''), p_client_request_id
  )
  returning id into v_payment_id;

  insert into public.audit_logs (user_id, action, entity_type, entity_id, metadata)
  values (
    v_user_id, 'payment.created', 'payment', v_payment_id,
    jsonb_build_object('transaction_id', p_transaction_id, 'amount', p_amount)
  );

  select total - paid_amount, status, paid_amount
  into v_remaining, v_transaction.status, v_transaction.paid_amount
  from public.transactions
  where id = p_transaction_id;

  return jsonb_build_object(
    'payment_id', v_payment_id,
    'paid_amount', v_transaction.paid_amount,
    'status', v_transaction.status,
    'remaining', v_remaining,
    'idempotent', false
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: void_payment (void, bukan hard delete)
-- ---------------------------------------------------------------------------
create or replace function public.void_payment(p_payment_id uuid, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_payment public.payments%rowtype;
begin
  if v_user_id is null then
    raise exception 'Anda harus masuk.' using errcode = '42501';
  end if;

  if p_reason is null or char_length(btrim(p_reason)) < 3 then
    raise exception 'Alasan pembatalan wajib diisi minimal 3 karakter.' using errcode = '22023';
  end if;

  select * into v_payment
  from public.payments
  where id = p_payment_id
    and user_id = v_user_id
  for update;

  if not found then
    raise exception 'Pembayaran tidak ditemukan.' using errcode = 'P0002';
  end if;

  if v_payment.voided_at is not null then
    return jsonb_build_object('payment_id', v_payment.id, 'already_voided', true);
  end if;

  update public.payments
  set voided_at = now(), void_reason = btrim(p_reason)
  where id = p_payment_id;

  insert into public.audit_logs (user_id, action, entity_type, entity_id, metadata)
  values (
    v_user_id, 'payment.voided', 'payment', p_payment_id,
    jsonb_build_object('reason', btrim(p_reason))
  );

  return jsonb_build_object('payment_id', p_payment_id, 'already_voided', false);
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: dashboard_summary
-- ---------------------------------------------------------------------------
create or replace function public.dashboard_summary(p_from date default null, p_to date default null)
returns table (
  total_outstanding bigint,
  customer_count bigint,
  unpaid_count bigint,
  transaction_count bigint,
  period_new_total bigint,
  period_paid_total bigint,
  period_transaction_count bigint
)
language sql
stable
security invoker
set search_path = public
as $$
  with active_transactions as (
    select *
    from public.transactions
    where user_id = auth.uid()
      and voided_at is null
  ),
  period_transactions as (
    select *
    from active_transactions
    where (p_from is null or transaction_date >= p_from)
      and (p_to is null or transaction_date <= p_to)
  )
  select
    coalesce((select sum(total - paid_amount) from active_transactions where status <> 'lunas'), 0),
    (select count(*) from public.customers where user_id = auth.uid() and archived_at is null),
    (select count(*) from active_transactions where status <> 'lunas'),
    (select count(*) from active_transactions),
    coalesce((select sum(total) from period_transactions), 0),
    coalesce((
      select sum(p.amount)
      from public.payments p
      join active_transactions t on t.id = p.transaction_id
      where p.voided_at is null
        and (p_from is null or p.paid_at >= p_from)
        and (p_to is null or p.paid_at <= p_to)
    ), 0),
    (select count(*) from period_transactions);
$$;

-- ---------------------------------------------------------------------------
-- RPC: search_transactions (server-side search/filter/pagination)
-- ---------------------------------------------------------------------------
create or replace function public.search_transactions(
  p_search text default null,
  p_status text default null,
  p_customer_id uuid default null,
  p_date_from date default null,
  p_date_to date default null,
  p_min_total bigint default null,
  p_max_total bigint default null,
  p_limit integer default 20,
  p_offset integer default 0
)
returns table (
  id uuid,
  customer_id uuid,
  customer_name text,
  invoice_id uuid,
  invoice_number text,
  transaction_date date,
  due_date date,
  subtotal bigint,
  discount bigint,
  total bigint,
  paid_amount bigint,
  status text,
  notes text,
  created_at timestamptz,
  total_count bigint
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    t.id,
    t.customer_id,
    c.name as customer_name,
    i.id as invoice_id,
    i.invoice_number,
    t.transaction_date,
    t.due_date,
    t.subtotal,
    t.discount,
    t.total,
    t.paid_amount,
    t.status::text,
    t.notes,
    t.created_at,
    count(*) over() as total_count
  from public.transactions t
  join public.customers c on c.id = t.customer_id
  join public.invoices i on i.transaction_id = t.id
  where t.user_id = auth.uid()
    and t.voided_at is null
    and (p_status is null or p_status = '' or t.status::text = p_status)
    and (p_customer_id is null or t.customer_id = p_customer_id)
    and (p_date_from is null or t.transaction_date >= p_date_from)
    and (p_date_to is null or t.transaction_date <= p_date_to)
    and (p_min_total is null or t.total >= p_min_total)
    and (p_max_total is null or t.total <= p_max_total)
    and (
      p_search is null
      or btrim(p_search) = ''
      or c.name ilike '%' || btrim(p_search) || '%'
      or i.invoice_number ilike '%' || btrim(p_search) || '%'
      or coalesce(t.notes, '') ilike '%' || btrim(p_search) || '%'
    )
  order by t.transaction_date desc, t.created_at desc
  limit least(greatest(coalesce(p_limit, 20), 1), 100)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.transactions enable row level security;
alter table public.transaction_items enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.payments enable row level security;
alter table public.invoice_sequences enable row level security;
alter table public.audit_logs enable row level security;

-- profiles
create policy "profiles_select_own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- customers
create policy "customers_select_own" on public.customers
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "customers_insert_own" on public.customers
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "customers_update_own" on public.customers
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- transaksi & item: hanya baca dari client. Mutasi lewat RPC.
create policy "transactions_select_own" on public.transactions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "transaction_items_select_own" on public.transaction_items
  for select to authenticated using ((select auth.uid()) = user_id);

-- invoice & item: read only, snapshot immutable
create policy "invoices_select_own" on public.invoices
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "invoice_items_select_own" on public.invoice_items
  for select to authenticated using ((select auth.uid()) = user_id);

-- payments: read only dari client. Mutasi lewat RPC.
create policy "payments_select_own" on public.payments
  for select to authenticated using ((select auth.uid()) = user_id);

-- audit log: hanya baca milik sendiri
create policy "audit_logs_select_own" on public.audit_logs
  for select to authenticated using ((select auth.uid()) = user_id);

-- invoice_sequences: tidak ada policy = tidak dapat diakses client.

-- ---------------------------------------------------------------------------
-- Function permissions
-- ---------------------------------------------------------------------------
revoke all on function public.next_invoice_number(uuid, date) from public;
revoke all on function public.create_transaction(uuid, date, date, bigint, text, jsonb, uuid) from public;
revoke all on function public.record_payment(uuid, bigint, public.payment_method, date, text, uuid) from public;
revoke all on function public.void_payment(uuid, text) from public;

grant execute on function public.create_transaction(uuid, date, date, bigint, text, jsonb, uuid) to authenticated;
grant execute on function public.record_payment(uuid, bigint, public.payment_method, date, text, uuid) to authenticated;
grant execute on function public.void_payment(uuid, text) to authenticated;

revoke all on function public.dashboard_summary(date, date) from public;
grant execute on function public.dashboard_summary(date, date) to authenticated;

revoke all on function public.search_transactions(text, text, uuid, date, date, bigint, bigint, integer, integer) from public;
grant execute on function public.search_transactions(text, text, uuid, date, date, bigint, bigint, integer, integer) to authenticated;

-- Seed memakai service role; tidak ada akses anon.
revoke all on table public.profiles from anon;
revoke all on table public.customers from anon;
revoke all on table public.transactions from anon;
revoke all on table public.transaction_items from anon;
revoke all on table public.invoices from anon;
revoke all on table public.invoice_items from anon;
revoke all on table public.payments from anon;
revoke all on table public.invoice_sequences from anon;
revoke all on table public.audit_logs from anon;
