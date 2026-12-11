export type TransactionStatus = "belum_lunas" | "sebagian" | "lunas";
export type PaymentMethod = "tunai" | "transfer" | "lainnya";

export interface Profile {
  id: string;
  business_name: string;
  owner_name: string | null;
  phone: string | null;
  address: string | null;
  invoice_prefix: string;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  user_id: string;
  name: string;
  phone: string | null;
  address: string | null;
  notes: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  customer_id: string;
  idempotency_key: string;
  transaction_date: string;
  due_date: string | null;
  subtotal: number;
  discount: number;
  total: number;
  paid_amount: number;
  status: TransactionStatus;
  notes: string | null;
  voided_at: string | null;
  void_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface TransactionItem {
  id: string;
  transaction_id: string;
  user_id: string;
  description: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  position: number;
}

export interface Invoice {
  id: string;
  user_id: string;
  transaction_id: string;
  invoice_number: string;
  issue_date: string;
  due_date: string | null;
  business_name: string;
  business_address: string | null;
  business_phone: string | null;
  customer_name: string;
  customer_phone: string | null;
  customer_address: string | null;
  notes: string | null;
  subtotal: number;
  discount: number;
  total: number;
  created_at: string;
}

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  user_id: string;
  description: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  position: number;
}

export interface Payment {
  id: string;
  user_id: string;
  transaction_id: string;
  amount: number;
  method: PaymentMethod;
  paid_at: string;
  note: string | null;
  client_request_id: string;
  voided_at: string | null;
  void_reason: string | null;
  created_at: string;
}

export interface TransactionSearchRow {
  id: string;
  customer_id: string;
  customer_name: string;
  invoice_id: string;
  invoice_number: string;
  transaction_date: string;
  due_date: string | null;
  subtotal: number;
  discount: number;
  total: number;
  paid_amount: number;
  status: TransactionStatus;
  notes: string | null;
  created_at: string;
  total_count: number;
}

export interface DashboardSummary {
  total_outstanding: number;
  customer_count: number;
  unpaid_count: number;
  transaction_count: number;
  period_new_total: number;
  period_paid_total: number;
  period_transaction_count: number;
}

export interface CustomerBalanceRow {
  customer_id: string;
  balance: number;
}

export interface ActionResult<T = undefined> {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[]>;
  data?: T;
}
