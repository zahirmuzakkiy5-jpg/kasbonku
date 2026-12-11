import type { SupabaseClient } from "@supabase/supabase-js";
import { toSafeInteger } from "@/lib/format";
import type {
  Customer,
  CustomerBalanceRow,
  DashboardSummary,
  Invoice,
  InvoiceItem,
  Payment,
  Profile,
  Transaction,
  TransactionItem,
  TransactionSearchRow,
  TransactionStatus,
} from "@/lib/types";

type Db = SupabaseClient;

export interface PageResult<T> {
  items: T[];
  total: number;
}

export interface RecentPaymentView {
  id: string;
  amount: number;
  paid_at: string;
  method: Payment["method"];
  note: string | null;
  transaction_id: string;
  invoice_id: string | null;
  invoice_number: string | null;
  customer_name: string;
}

export interface OutstandingView {
  id: string;
  customer_id: string;
  customer_name: string;
  invoice_id: string;
  invoice_number: string;
  total: number;
  paid_amount: number;
  remaining: number;
  due_date: string | null;
  status: TransactionStatus;
}

export interface CustomerWithBalance extends Customer {
  balance: number;
  transaction_count: number;
}

export interface CustomerTransactionView extends Transaction {
  invoice_number: string;
  invoice_id: string;
}

export interface TransactionDetail {
  transaction: Transaction;
  customer: Customer;
  invoice: Invoice;
  items: TransactionItem[];
  payments: Payment[];
}

export interface InvoiceListRow extends Invoice {
  status: TransactionStatus;
  paid_amount: number;
  due_date_live: string | null;
}

function asRows<T>(data: unknown): T[] {
  return (Array.isArray(data) ? data : []) as T[];
}

function asRow<T>(data: unknown): T | null {
  return data ? (data as T) : null;
}

export async function getDashboardSummary(
  supabase: Db,
  from: string | null,
  to: string | null,
): Promise<DashboardSummary> {
  const { data, error } = await supabase.rpc("dashboard_summary", {
    p_from: from,
    p_to: to,
  });
  if (error) throw new Error(error.message);
  const row = asRows<DashboardSummary>(data)[0];
  return {
    total_outstanding: toSafeInteger(row?.total_outstanding),
    customer_count: toSafeInteger(row?.customer_count),
    unpaid_count: toSafeInteger(row?.unpaid_count),
    transaction_count: toSafeInteger(row?.transaction_count),
    period_new_total: toSafeInteger(row?.period_new_total),
    period_paid_total: toSafeInteger(row?.period_paid_total),
    period_transaction_count: toSafeInteger(row?.period_transaction_count),
  };
}

export async function getRecentPayments(
  supabase: Db,
  userId: string,
  limit = 5,
): Promise<RecentPaymentView[]> {
  const { data: payments } = await supabase
    .from("payments")
    .select("id, amount, paid_at, method, note, transaction_id")
    .eq("user_id", userId)
    .is("voided_at", null)
    .order("paid_at", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  const paymentRows = asRows<Payment>(payments);
  if (paymentRows.length === 0) return [];

  const transactionIds = [...new Set(paymentRows.map((payment) => payment.transaction_id))];

  const [{ data: transactions }, { data: invoices }] = await Promise.all([
    supabase
      .from("transactions")
      .select("id, customer_id")
      .eq("user_id", userId)
      .in("id", transactionIds),
    supabase
      .from("invoices")
      .select("id, transaction_id, invoice_number")
      .eq("user_id", userId)
      .in("transaction_id", transactionIds),
  ]);

  const transactionRows = asRows<Pick<Transaction, "id" | "customer_id">>(transactions);
  const customerIds = [...new Set(transactionRows.map((row) => row.customer_id))];
  const { data: customers } = customerIds.length
    ? await supabase.from("customers").select("id, name").eq("user_id", userId).in("id", customerIds)
    : { data: [] };

  const customerMap = new Map(
    asRows<Pick<Customer, "id" | "name">>(customers).map((row) => [row.id, row.name]),
  );
  const transactionMap = new Map(
    transactionRows.map((row) => [row.id, row] as const),
  );
  const invoiceMap = new Map(
    asRows<Pick<Invoice, "id" | "transaction_id" | "invoice_number">>(invoices).map((row) => [
      row.transaction_id,
      row,
    ]),
  );

  return paymentRows.map((payment) => {
    const transaction = transactionMap.get(payment.transaction_id);
    const invoice = invoiceMap.get(payment.transaction_id);
    return {
      id: payment.id,
      amount: toSafeInteger(payment.amount),
      paid_at: payment.paid_at,
      method: payment.method,
      note: payment.note,
      transaction_id: payment.transaction_id,
      invoice_id: invoice?.id ?? null,
      invoice_number: invoice?.invoice_number ?? null,
      customer_name: customerMap.get(transaction?.customer_id ?? "") ?? "Pelanggan",
    };
  });
}

export async function getOutstandingTransactions(
  supabase: Db,
  limit = 5,
): Promise<OutstandingView[]> {
  const { data } = await supabase
    .from("transactions")
    .select("id, customer_id, total, paid_amount, due_date, status")
    .is("voided_at", null)
    .neq("status", "lunas")
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("transaction_date", { ascending: true })
    .limit(limit);

  const rows = asRows<Transaction>(data);
  if (rows.length === 0) return [];

  const ids = rows.map((row) => row.id);
  const customerIds = [...new Set(rows.map((row) => row.customer_id))];
  const [{ data: invoices }, { data: customers }] = await Promise.all([
    supabase.from("invoices").select("id, transaction_id, invoice_number").in("transaction_id", ids),
    supabase.from("customers").select("id, name").in("id", customerIds),
  ]);

  const invoiceMap = new Map(
    asRows<Pick<Invoice, "id" | "transaction_id" | "invoice_number">>(invoices).map((row) => [
      row.transaction_id,
      row,
    ]),
  );
  const customerMap = new Map(
    asRows<Pick<Customer, "id" | "name">>(customers).map((row) => [row.id, row.name]),
  );

  return rows.map((row) => {
    const invoice = invoiceMap.get(row.id);
    return {
      id: row.id,
      customer_id: row.customer_id,
      customer_name: customerMap.get(row.customer_id) ?? "Pelanggan",
      invoice_id: invoice?.id ?? "",
      invoice_number: invoice?.invoice_number ?? "-",
      total: toSafeInteger(row.total),
      paid_amount: toSafeInteger(row.paid_amount),
      remaining: toSafeInteger(row.total) - toSafeInteger(row.paid_amount),
      due_date: row.due_date,
      status: row.status,
    };
  });
}

export async function getCustomerBalances(
  supabase: Db,
  userId: string,
  customerIds: string[],
): Promise<Map<string, { balance: number; count: number }>> {
  if (customerIds.length === 0) return new Map();

  const { data } = await supabase
    .from("transactions")
    .select("customer_id, total, paid_amount")
    .eq("user_id", userId)
    .is("voided_at", null)
    .in("customer_id", customerIds);

  const result = new Map<string, { balance: number; count: number }>();
  for (const row of asRows<Pick<Transaction, "customer_id" | "total" | "paid_amount">>(data)) {
    const current = result.get(row.customer_id) ?? { balance: 0, count: 0 };
    result.set(row.customer_id, {
      balance: current.balance + (toSafeInteger(row.total) - toSafeInteger(row.paid_amount)),
      count: current.count + 1,
    });
  }
  return result;
}

export async function listCustomers(
  supabase: Db,
  userId: string,
  options: { query: string; page: number; pageSize: number; archived: boolean },
): Promise<PageResult<CustomerWithBalance>> {
  const from = (options.page - 1) * options.pageSize;
  const to = from + options.pageSize - 1;

  let query = supabase
    .from("customers")
    .select("*", { count: "exact" })
    .eq("user_id", userId)
    .order(options.archived ? "archived_at" : "name", { ascending: !options.archived })
    .range(from, to);

  if (options.archived) {
    query = query.not("archived_at", "is", null);
  } else {
    query = query.is("archived_at", null);
  }

  const term = options.query.replace(/[%_,()]/g, "").trim();
  if (term) {
    query = query.or(`name.ilike.%${term}%,phone.ilike.%${term}%,address.ilike.%${term}%`);
  }

  const { data, count, error } = await query;
  if (error) throw new Error(error.message);

  const customers = asRows<Customer>(data);
  const balances = await getCustomerBalances(
    supabase,
    userId,
    customers.map((customer) => customer.id),
  );

  return {
    items: customers.map((customer) => ({
      ...customer,
      balance: balances.get(customer.id)?.balance ?? 0,
      transaction_count: balances.get(customer.id)?.count ?? 0,
    })),
    total: count ?? 0,
  };
}

export async function getCustomer(
  supabase: Db,
  userId: string,
  customerId: string,
): Promise<Customer | null> {
  const { data } = await supabase
    .from("customers")
    .select("*")
    .eq("id", customerId)
    .eq("user_id", userId)
    .maybeSingle();
  return asRow<Customer>(data);
}

export async function getCustomerTransactions(
  supabase: Db,
  userId: string,
  customerId: string,
): Promise<CustomerTransactionView[]> {
  const { data } = await supabase
    .from("transactions")
    .select("*")
    .eq("user_id", userId)
    .eq("customer_id", customerId)
    .is("voided_at", null)
    .order("transaction_date", { ascending: false })
    .order("created_at", { ascending: false });

  const rows = asRows<Transaction>(data);
  if (rows.length === 0) return [];

  const { data: invoices } = await supabase
    .from("invoices")
    .select("id, transaction_id, invoice_number")
    .eq("user_id", userId)
    .in("transaction_id", rows.map((row) => row.id));

  const invoiceMap = new Map(
    asRows<Pick<Invoice, "id" | "transaction_id" | "invoice_number">>(invoices).map((row) => [
      row.transaction_id,
      row,
    ]),
  );

  return rows.map((row) => ({
    ...row,
    invoice_id: invoiceMap.get(row.id)?.id ?? "",
    invoice_number: invoiceMap.get(row.id)?.invoice_number ?? "-",
  }));
}

export async function searchTransactions(
  supabase: Db,
  filters: {
    search: string;
    status: string;
    customerId: string;
    dateFrom: string;
    dateTo: string;
    minTotal: number | null;
    maxTotal: number | null;
    page: number;
    pageSize: number;
  },
): Promise<PageResult<TransactionSearchRow>> {
  const { data, error } = await supabase.rpc("search_transactions", {
    p_search: filters.search || null,
    p_status: filters.status || null,
    p_customer_id: filters.customerId || null,
    p_date_from: filters.dateFrom || null,
    p_date_to: filters.dateTo || null,
    p_min_total: filters.minTotal,
    p_max_total: filters.maxTotal,
    p_limit: filters.pageSize,
    p_offset: (filters.page - 1) * filters.pageSize,
  });
  if (error) throw new Error(error.message);

  const rows = asRows<TransactionSearchRow>(data).map((row) => ({
    ...row,
    subtotal: toSafeInteger(row.subtotal),
    discount: toSafeInteger(row.discount),
    total: toSafeInteger(row.total),
    paid_amount: toSafeInteger(row.paid_amount),
    total_count: toSafeInteger(row.total_count),
  }));

  return { items: rows, total: rows[0]?.total_count ?? 0 };
}

export async function getTransactionDetail(
  supabase: Db,
  userId: string,
  transactionId: string,
): Promise<TransactionDetail | null> {
  const { data: transactionData } = await supabase
    .from("transactions")
    .select("*")
    .eq("id", transactionId)
    .eq("user_id", userId)
    .is("voided_at", null)
    .maybeSingle();

  const transaction = asRow<Transaction>(transactionData);
  if (!transaction) return null;

  const [{ data: customerData }, { data: invoiceData }, { data: itemsData }, { data: paymentsData }] =
    await Promise.all([
      supabase
        .from("customers")
        .select("*")
        .eq("id", transaction.customer_id)
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("invoices")
        .select("*")
        .eq("transaction_id", transaction.id)
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("transaction_items")
        .select("*")
        .eq("transaction_id", transaction.id)
        .eq("user_id", userId)
        .order("position"),
      supabase
        .from("payments")
        .select("*")
        .eq("transaction_id", transaction.id)
        .eq("user_id", userId)
        .order("paid_at", { ascending: false })
        .order("created_at", { ascending: false }),
    ]);

  const customer = asRow<Customer>(customerData);
  const invoice = asRow<Invoice>(invoiceData);
  if (!customer || !invoice) return null;

  return {
    transaction: {
      ...transaction,
      subtotal: toSafeInteger(transaction.subtotal),
      discount: toSafeInteger(transaction.discount),
      total: toSafeInteger(transaction.total),
      paid_amount: toSafeInteger(transaction.paid_amount),
    },
    customer,
    invoice,
    items: asRows<TransactionItem>(itemsData).map((item) => ({
      ...item,
      quantity: Number(item.quantity),
      unit_price: toSafeInteger(item.unit_price),
      line_total: toSafeInteger(item.line_total),
    })),
    payments: asRows<Payment>(paymentsData).map((payment) => ({
      ...payment,
      amount: toSafeInteger(payment.amount),
    })),
  };
}

export async function listInvoices(
  supabase: Db,
  userId: string,
  options: { query: string; status: string; page: number; pageSize: number },
): Promise<PageResult<InvoiceListRow>> {
  const result = await searchTransactions(supabase, {
    search: options.query,
    status: options.status,
    customerId: "",
    dateFrom: "",
    dateTo: "",
    minTotal: null,
    maxTotal: null,
    page: options.page,
    pageSize: options.pageSize,
  });

  if (result.items.length === 0) return { items: [], total: result.total };

  const { data: invoices } = await supabase
    .from("invoices")
    .select("*")
    .eq("user_id", userId)
    .in(
      "transaction_id",
      result.items.map((transaction) => transaction.id),
    );

  const invoiceMap = new Map(
    asRows<Invoice>(invoices).map((invoice) => [invoice.transaction_id, invoice]),
  );

  const items = result.items.flatMap((transaction) => {
    const invoice = invoiceMap.get(transaction.id);
    if (!invoice) return [];
    return [
      {
        ...invoice,
        subtotal: toSafeInteger(invoice.subtotal),
        discount: toSafeInteger(invoice.discount),
        total: toSafeInteger(invoice.total),
        status: transaction.status,
        paid_amount: toSafeInteger(transaction.paid_amount),
        due_date_live: transaction.due_date,
      },
    ];
  });

  return { items, total: result.total };
}

export interface InvoiceDetail {
  invoice: Invoice;
  transaction: Transaction;
  items: InvoiceItem[];
  payments: Payment[];
}

export async function getInvoiceDetail(
  supabase: Db,
  userId: string,
  invoiceId: string,
): Promise<InvoiceDetail | null> {
  const { data: invoiceData } = await supabase
    .from("invoices")
    .select("*")
    .eq("id", invoiceId)
    .eq("user_id", userId)
    .maybeSingle();

  const invoice = asRow<Invoice>(invoiceData);
  if (!invoice) return null;

  const [{ data: transactionData }, { data: itemsData }, { data: paymentsData }] =
    await Promise.all([
      supabase
        .from("transactions")
        .select("*")
        .eq("id", invoice.transaction_id)
        .eq("user_id", userId)
        .is("voided_at", null)
        .maybeSingle(),
      supabase
        .from("invoice_items")
        .select("*")
        .eq("invoice_id", invoice.id)
        .eq("user_id", userId)
        .order("position"),
      supabase
        .from("payments")
        .select("*")
        .eq("transaction_id", invoice.transaction_id)
        .eq("user_id", userId)
        .is("voided_at", null)
        .order("paid_at", { ascending: false }),
    ]);

  const transaction = asRow<Transaction>(transactionData);
  if (!transaction) return null;

  return {
    invoice: {
      ...invoice,
      subtotal: toSafeInteger(invoice.subtotal),
      discount: toSafeInteger(invoice.discount),
      total: toSafeInteger(invoice.total),
    },
    transaction: {
      ...transaction,
      subtotal: toSafeInteger(transaction.subtotal),
      discount: toSafeInteger(transaction.discount),
      total: toSafeInteger(transaction.total),
      paid_amount: toSafeInteger(transaction.paid_amount),
    },
    items: asRows<InvoiceItem>(itemsData).map((item) => ({
      ...item,
      quantity: Number(item.quantity),
      unit_price: toSafeInteger(item.unit_price),
      line_total: toSafeInteger(item.line_total),
    })),
    payments: asRows<Payment>(paymentsData).map((payment) => ({
      ...payment,
      amount: toSafeInteger(payment.amount),
    })),
  };
}

export async function getSettingsProfile(
  supabase: Db,
  userId: string,
): Promise<Profile | null> {
  const { data } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  return asRow<Profile>(data);
}

export interface PaymentOption {
  id: string;
  customer_name: string;
  invoice_number: string;
  total: number;
  paid_amount: number;
  remaining: number;
}

export async function getPaymentOptions(
  supabase: Db,
  userId: string,
): Promise<PaymentOption[]> {
  const { data } = await supabase
    .from("transactions")
    .select("id, customer_id, total, paid_amount, status")
    .eq("user_id", userId)
    .is("voided_at", null)
    .neq("status", "lunas")
    .order("transaction_date", { ascending: true })
    .limit(100);

  const rows = asRows<Transaction>(data);
  if (rows.length === 0) return [];

  const customerIds = [...new Set(rows.map((row) => row.customer_id))];
  const [{ data: customers }, { data: invoices }] = await Promise.all([
    supabase.from("customers").select("id, name").in("id", customerIds),
    supabase
      .from("invoices")
      .select("transaction_id, invoice_number")
      .in("transaction_id", rows.map((row) => row.id)),
  ]);

  const customerMap = new Map(
    asRows<Pick<Customer, "id" | "name">>(customers).map((row) => [row.id, row.name]),
  );
  const invoiceMap = new Map(
    asRows<Pick<Invoice, "transaction_id" | "invoice_number">>(invoices).map((row) => [
      row.transaction_id,
      row.invoice_number,
    ]),
  );

  return rows.map((row) => ({
    id: row.id,
    customer_name: customerMap.get(row.customer_id) ?? "Pelanggan",
    invoice_number: invoiceMap.get(row.id) ?? "-",
    total: toSafeInteger(row.total),
    paid_amount: toSafeInteger(row.paid_amount),
    remaining: toSafeInteger(row.total) - toSafeInteger(row.paid_amount),
  }));
}

export type { CustomerBalanceRow };
