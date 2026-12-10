-- Heybella — 0003: inventario, ventas/TPV, caja, gastos, comisiones, bonos

-- ---------------------------------------------------------------------------
-- Inventario
-- ---------------------------------------------------------------------------

create table suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_name text,
  phone text,
  email text,
  notes text,
  created_at timestamptz not null default now()
);

create table products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sku text unique,
  barcode text unique,
  category text,
  supplier_id uuid references suppliers(id),
  cost_price numeric(10,2) not null default 0,
  sale_price numeric(10,2) not null default 0,
  vat_rate numeric(5,2) not null default 21.00,
  is_sellable boolean not null default true,
  is_consumable boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table service_products (
  service_id uuid not null references services(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  quantity_used numeric(10,3) not null default 1,
  primary key (service_id, product_id)
);

create table inventory (
  product_id uuid not null references products(id) on delete cascade,
  location_id uuid not null references locations(id) on delete cascade,
  quantity numeric(12,3) not null default 0,
  min_stock numeric(12,3) not null default 0,
  updated_at timestamptz not null default now(),
  primary key (product_id, location_id)
);

create table inventory_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id),
  location_id uuid not null references locations(id),
  type text not null check (type in ('in', 'out', 'adjustment', 'consumption')),
  quantity numeric(12,3) not null,
  reference_type text,
  reference_id uuid,
  note text,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table stock_transfers (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id),
  from_location_id uuid not null references locations(id),
  to_location_id uuid not null references locations(id) check (to_location_id <> from_location_id),
  quantity numeric(12,3) not null check (quantity > 0),
  status text not null default 'pending' check (status in ('pending', 'in_transit', 'received', 'cancelled')),
  requested_by uuid references profiles(id),
  received_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  received_at timestamptz
);

-- ---------------------------------------------------------------------------
-- Ventas / TPV
-- ---------------------------------------------------------------------------

create table sales (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references locations(id),
  customer_id uuid references customers(id),
  appointment_id uuid references appointments(id),
  staff_id uuid references staff(id),
  status text not null default 'open' check (status in ('open', 'completed', 'refunded', 'partially_refunded', 'cancelled')),
  subtotal numeric(10,2) not null default 0,
  discount_total numeric(10,2) not null default 0,
  tax_total numeric(10,2) not null default 0,
  tip_total numeric(10,2) not null default 0,
  total numeric(10,2) not null default 0,
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'partial', 'paid')),
  created_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

create table sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references sales(id) on delete cascade,
  item_type text not null check (item_type in ('service', 'product', 'package')),
  reference_id uuid,
  description text not null,
  quantity numeric(10,2) not null default 1,
  unit_price numeric(10,2) not null,
  vat_rate numeric(5,2) not null default 21.00,
  discount numeric(10,2) not null default 0,
  commission_staff_id uuid references staff(id),
  total numeric(10,2) not null
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references sales(id) on delete cascade,
  method text not null check (method in ('cash', 'card', 'bizum', 'transfer', 'online')),
  amount numeric(10,2) not null check (amount > 0),
  status text not null default 'completed' check (status in ('pending', 'completed', 'failed')),
  reference text,
  processed_at timestamptz not null default now(),
  created_by uuid references profiles(id)
);

create table refunds (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references sales(id),
  payment_id uuid references payments(id),
  amount numeric(10,2) not null check (amount > 0),
  reason text,
  processed_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Caja
-- ---------------------------------------------------------------------------

create table cash_registers (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references locations(id),
  name text not null default 'Caja principal'
);

create table cash_sessions (
  id uuid primary key default gen_random_uuid(),
  cash_register_id uuid not null references cash_registers(id),
  opened_by uuid references profiles(id),
  opened_at timestamptz not null default now(),
  opening_balance numeric(10,2) not null default 0,
  closed_by uuid references profiles(id),
  closed_at timestamptz,
  closing_balance_declared numeric(10,2),
  closing_balance_expected numeric(10,2),
  difference numeric(10,2),
  status text not null default 'open' check (status in ('open', 'closed')),
  notes text
);

create table cash_movements (
  id uuid primary key default gen_random_uuid(),
  cash_session_id uuid not null references cash_sessions(id) on delete cascade,
  type text not null check (type in ('income', 'expense', 'withdrawal', 'sale_payment')),
  method text not null check (method in ('cash', 'card', 'bizum', 'transfer', 'other')),
  amount numeric(10,2) not null,
  concept text not null,
  reference_sale_id uuid references sales(id),
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table expenses (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references locations(id),
  category text not null check (category in ('alquiler', 'personal', 'productos', 'materiales', 'servicios_basicos', 'publicidad', 'mantenimiento', 'otros')),
  concept text not null,
  amount numeric(10,2) not null check (amount >= 0),
  vat_rate numeric(5,2) not null default 21.00,
  supplier_id uuid references suppliers(id),
  expense_date date not null default current_date,
  payment_method text,
  receipt_url text,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Comisiones
-- ---------------------------------------------------------------------------

create table commission_rules (
  id uuid primary key default gen_random_uuid(),
  scope text not null check (scope in ('staff', 'service', 'product', 'global')),
  staff_id uuid references staff(id),
  service_id uuid references services(id),
  product_id uuid references products(id),
  type text not null check (type in ('percentage', 'fixed')),
  value numeric(10,2) not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table commissions (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references staff(id),
  sale_item_id uuid not null references sale_items(id),
  amount numeric(10,2) not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'paid')),
  period text,
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  paid_at timestamptz
);

-- ---------------------------------------------------------------------------
-- Bonos, tarjetas regalo y promociones (fase 2)
-- ---------------------------------------------------------------------------

create table packages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sessions_count int not null check (sessions_count > 0),
  validity_days int not null default 365,
  price numeric(10,2) not null,
  is_active boolean not null default true
);

create table package_services (
  package_id uuid not null references packages(id) on delete cascade,
  service_id uuid not null references services(id) on delete cascade,
  primary key (package_id, service_id)
);

create table package_transactions (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references packages(id),
  customer_id uuid not null references customers(id),
  sale_item_id uuid references sale_items(id),
  purchased_at timestamptz not null default now(),
  expires_at timestamptz not null,
  sessions_total int not null,
  sessions_used int not null default 0 check (sessions_used <= sessions_total),
  usable_location_ids uuid[] not null default '{}'
);

create table promotions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null check (type in ('percentage', 'fixed', 'birthday', 'recurring_customer')),
  value numeric(10,2) not null,
  starts_at timestamptz,
  ends_at timestamptz,
  conditions jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create trigger set_updated_at_products before update on products
  for each row execute function trigger_set_updated_at();
