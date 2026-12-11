import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getInvoiceDetail } from "@/lib/data";
import { generateInvoicePdf } from "@/lib/pdf/invoice-pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Anda harus masuk." }, { status: 401 });
  }

  const detail = await getInvoiceDetail(supabase, user.id, id);
  if (!detail) {
    return NextResponse.json({ error: "Invoice tidak ditemukan." }, { status: 404 });
  }

  try {
    const bytes = await generateInvoicePdf(detail);
    const filename = `Invoice-${detail.invoice.invoice_number.replace(/[^A-Za-z0-9._-]/g, "-")}.pdf`;

    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "private, no-store, max-age=0",
      },
    });
  } catch (error) {
    console.error("invoice-pdf", error);
    return NextResponse.json(
      { error: "PDF gagal dibuat. Silakan coba lagi." },
      { status: 500 },
    );
  }
}
