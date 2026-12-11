import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFPage,
} from "pdf-lib";
import { formatDateId, formatQuantity, formatRupiah, remainingAmount, statusLabel } from "@/lib/format";
import type { InvoiceDetail } from "@/lib/data";

const A4 = { width: 595.28, height: 841.89 };
const MARGIN = 46;
const COLORS = {
  ink: rgb(0.11, 0.1, 0.09),
  muted: rgb(0.42, 0.4, 0.38),
  line: rgb(0.85, 0.84, 0.82),
  brand: rgb(0.06, 0.46, 0.43),
  brandSoft: rgb(0.94, 0.99, 0.98),
  amberSoft: rgb(1, 0.97, 0.9),
  amber: rgb(0.65, 0.4, 0.04),
  green: rgb(0.02, 0.47, 0.34),
  white: rgb(1, 1, 1),
};

function sanitize(value: string): string {
  return value
    .replace(/\u00a0/g, " ")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/\r/g, "")
    .split("")
    .map((char) => (char.charCodeAt(0) <= 255 ? char : "?"))
    .join("");
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const paragraphs = sanitize(text).split("\n");
  const lines: string[] = [];

  for (const paragraph of paragraphs) {
    if (!paragraph.trim()) {
      lines.push("");
      continue;
    }
    const words = paragraph.split(/\s+/);
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        if (font.widthOfTextAtSize(word, size) > maxWidth) {
          let chunk = "";
          for (const char of word) {
            if (font.widthOfTextAtSize(chunk + char, size) > maxWidth) {
              lines.push(chunk);
              chunk = char;
            } else {
              chunk += char;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

interface Cursor {
  y: number;
  page: PDFPage;
  pageIndex: number;
}

export async function generateInvoicePdf(detail: InvoiceDetail): Promise<Uint8Array> {
  const { invoice, transaction, items, payments } = detail;
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const pages: PDFPage[] = [];
  const cursor: Cursor = { y: 0, page: pdf.addPage([A4.width, A4.height]), pageIndex: 1 };
  pages.push(cursor.page);
  cursor.y = A4.height - MARGIN;

  const text = (
    value: string,
    options: {
      x?: number;
      y?: number;
      size?: number;
      font?: PDFFont;
      color?: ReturnType<typeof rgb>;
      align?: "left" | "right";
      maxWidth?: number;
    } = {},
  ) => {
    const size = options.size ?? 9.5;
    const usedFont = options.font ?? font;
    const safe = sanitize(value);
    const width = usedFont.widthOfTextAtSize(safe, size);
    const x =
      options.align === "right"
        ? (options.x ?? A4.width - MARGIN) - width
        : (options.x ?? MARGIN);
    cursor.page.drawText(safe, {
      x,
      y: options.y ?? cursor.y,
      size,
      font: usedFont,
      color: options.color ?? COLORS.ink,
      maxWidth: options.maxWidth,
    });
  };

  const line = (y: number, color = COLORS.line, thickness = 0.8) => {
    cursor.page.drawLine({
      start: { x: MARGIN, y },
      end: { x: A4.width - MARGIN, y },
      thickness,
      color,
    });
  };

  const newPage = () => {
    cursor.page = pdf.addPage([A4.width, A4.height]);
    cursor.pageIndex += 1;
    pages.push(cursor.page);
    cursor.y = A4.height - MARGIN;
    text("Lanjutan invoice", { size: 8, color: COLORS.muted });
    text(invoice.invoice_number, {
      size: 8,
      color: COLORS.muted,
      align: "right",
    });
    cursor.y -= 12;
    line(cursor.y);
    cursor.y -= 20;
  };

  // Header
  text(invoice.business_name, { size: 19, font: bold });
  cursor.y -= 19;
  const businessLines = [
    invoice.business_address,
    invoice.business_phone,
  ].filter((value): value is string => Boolean(value));
  for (const businessLine of businessLines) {
    for (const wrapped of wrapText(businessLine, font, 8.5, 250)) {
      text(wrapped, { size: 8.5, color: COLORS.muted });
      cursor.y -= 11;
    }
  }

  const invoiceLabelY = A4.height - MARGIN;
  cursor.page.drawText("INVOICE", {
    x: A4.width - MARGIN - bold.widthOfTextAtSize("INVOICE", 9),
    y: invoiceLabelY,
    size: 9,
    font: bold,
    color: COLORS.brand,
  });
  cursor.page.drawText(sanitize(invoice.invoice_number), {
    x: A4.width - MARGIN - bold.widthOfTextAtSize(sanitize(invoice.invoice_number), 13),
    y: invoiceLabelY - 18,
    size: 13,
    font: bold,
    color: COLORS.ink,
  });
  cursor.page.drawText(sanitize(`Terbit: ${formatDateId(invoice.issue_date)}`), {
    x: A4.width - MARGIN - font.widthOfTextAtSize(`Terbit: ${formatDateId(invoice.issue_date)}`, 8.5),
    y: invoiceLabelY - 32,
    size: 8.5,
    font,
    color: COLORS.muted,
  });
  const dueText = `Jatuh tempo: ${invoice.due_date ? formatDateId(invoice.due_date) : "-"}`;
  cursor.page.drawText(sanitize(dueText), {
    x: A4.width - MARGIN - font.widthOfTextAtSize(dueText, 8.5),
    y: invoiceLabelY - 44,
    size: 8.5,
    font,
    color: COLORS.muted,
  });

  cursor.y = Math.min(cursor.y, invoiceLabelY - 62);
  line(cursor.y);
  cursor.y -= 24;

  // Bill to
  text("DITAGIHKAN KEPADA", { size: 7, font: bold, color: COLORS.muted });
  cursor.y -= 13;
  text(invoice.customer_name, { size: 11, font: bold });
  cursor.y -= 14;
  if (invoice.customer_phone) {
    text(invoice.customer_phone, { size: 8.5, color: COLORS.muted });
    cursor.y -= 11;
  }
  if (invoice.customer_address) {
    for (const addressLine of wrapText(invoice.customer_address, font, 8.5, 240)) {
      text(addressLine, { size: 8.5, color: COLORS.muted });
      cursor.y -= 11;
    }
  }

  const statusText = statusLabel(transaction.status);
  const statusWidth = bold.widthOfTextAtSize(statusText, 9) + 20;
  const statusX = A4.width - MARGIN - statusWidth;
  cursor.page.drawRectangle({
    x: statusX,
    y: cursor.y + 4,
    width: statusWidth,
    height: 20,
    color: transaction.status === "lunas" ? COLORS.brandSoft : COLORS.amberSoft,
    borderColor: transaction.status === "lunas" ? COLORS.brand : COLORS.amber,
    borderWidth: 0.7,
  });
  cursor.page.drawText(sanitize(statusText), {
    x: statusX + 10,
    y: cursor.y + 10,
    size: 9,
    font: bold,
    color: transaction.status === "lunas" ? COLORS.brand : COLORS.amber,
  });
  cursor.y -= 28;

  // Items table
  const columns = {
    description: MARGIN,
    qty: 400,
    price: 468,
    total: A4.width - MARGIN,
  };

  const drawTableHeader = () => {
    cursor.page.drawRectangle({
      x: MARGIN,
      y: cursor.y - 4,
      width: A4.width - MARGIN * 2,
      height: 20,
      color: COLORS.brandSoft,
    });
    text("DESKRIPSI", { size: 7, font: bold, color: COLORS.muted, y: cursor.y + 2 });
    text("QTY", { size: 7, font: bold, color: COLORS.muted, x: columns.qty, align: "right", y: cursor.y + 2 });
    text("HARGA", { size: 7, font: bold, color: COLORS.muted, x: columns.price, align: "right", y: cursor.y + 2 });
    text("JUMLAH", { size: 7, font: bold, color: COLORS.muted, x: columns.total, align: "right", y: cursor.y + 2 });
    cursor.y -= 20;
  };

  drawTableHeader();

  for (const item of items) {
    const descriptionLines = wrapText(item.description, font, 8.5, 300);
    const rowHeight = Math.max(18, descriptionLines.length * 11 + 8);
    if (cursor.y - rowHeight < 150) {
      newPage();
      drawTableHeader();
    }

    let descriptionY = cursor.y - 3;
    for (const descriptionLine of descriptionLines) {
      cursor.page.drawText(descriptionLine, {
        x: columns.description,
        y: descriptionY,
        size: 8.5,
        font,
        color: COLORS.ink,
      });
      descriptionY -= 11;
    }

    const cellY = cursor.y - 3;
    cursor.page.drawText(sanitize(formatQuantity(item.quantity)), {
      x: columns.qty - font.widthOfTextAtSize(formatQuantity(item.quantity), 8.5),
      y: cellY,
      size: 8.5,
      font,
      color: COLORS.muted,
    });
    cursor.page.drawText(sanitize(formatRupiah(item.unit_price)), {
      x: columns.price - font.widthOfTextAtSize(formatRupiah(item.unit_price), 8.5),
      y: cellY,
      size: 8.5,
      font,
      color: COLORS.muted,
    });
    cursor.page.drawText(sanitize(formatRupiah(item.line_total)), {
      x: columns.total - bold.widthOfTextAtSize(formatRupiah(item.line_total), 8.5),
      y: cellY,
      size: 8.5,
      font: bold,
      color: COLORS.ink,
    });

    cursor.y -= rowHeight;
    line(cursor.y + 6, COLORS.line, 0.4);
  }

  cursor.y -= 12;

  // Totals
  const totalsX = 360;
  const totalsWidth = A4.width - MARGIN - totalsX;
  const drawTotalRow = (label: string, value: string, boldRow = false, accent = false) => {
    if (accent) {
      cursor.page.drawRectangle({
        x: totalsX,
        y: cursor.y - 5,
        width: totalsWidth,
        height: 20,
        color: COLORS.amberSoft,
      });
    }
    cursor.page.drawText(sanitize(label), {
      x: totalsX + (accent ? 6 : 0),
      y: cursor.y,
      size: boldRow ? 9.5 : 8.5,
      font: boldRow ? bold : font,
      color: accent ? COLORS.amber : COLORS.muted,
    });
    const valueFont = boldRow ? bold : font;
    cursor.page.drawText(sanitize(value), {
      x: A4.width - MARGIN - valueFont.widthOfTextAtSize(value, boldRow ? 9.5 : 8.5),
      y: cursor.y,
      size: boldRow ? 9.5 : 8.5,
      font: valueFont,
      color: accent ? COLORS.amber : COLORS.ink,
    });
    cursor.y -= accent ? 22 : 14;
  };

  drawTotalRow("Subtotal", formatRupiah(transaction.subtotal));
  if (transaction.discount > 0) {
    drawTotalRow("Diskon", `-${formatRupiah(transaction.discount)}`);
  }
  drawTotalRow("Total", formatRupiah(transaction.total), true);
  drawTotalRow("Sudah dibayar", formatRupiah(transaction.paid_amount));
  drawTotalRow(
    "Sisa utang",
    formatRupiah(remainingAmount(transaction.total, transaction.paid_amount)),
    true,
    true,
  );

  // Payments
  const activePayments = payments.filter((payment) => !payment.voided_at);
  if (activePayments.length > 0) {
    if (cursor.y < 220) newPage();
    cursor.y -= 8;
    text("RIWAYAT PEMBAYARAN", { size: 7, font: bold, color: COLORS.muted });
    cursor.y -= 14;
    for (const payment of activePayments) {
      if (cursor.y < 80) newPage();
      const method = payment.method === "tunai" ? "Tunai" : payment.method === "transfer" ? "Transfer" : "Lainnya";
      text(`${formatDateId(payment.paid_at)} · ${method}${payment.note ? ` · ${payment.note}` : ""}`, {
        size: 8,
        color: COLORS.muted,
        maxWidth: 380,
      });
      text(formatRupiah(payment.amount), {
        size: 8,
        font: bold,
        align: "right",
        color: COLORS.green,
      });
      cursor.y -= 13;
    }
  }

  // Notes
  if (invoice.notes) {
    if (cursor.y < 150) newPage();
    cursor.y -= 10;
    line(cursor.y);
    cursor.y -= 16;
    text("CATATAN", { size: 7, font: bold, color: COLORS.muted });
    cursor.y -= 12;
    for (const noteLine of wrapText(invoice.notes, font, 8, A4.width - MARGIN * 2)) {
      if (cursor.y < 60) newPage();
      text(noteLine, { size: 8, color: COLORS.muted });
      cursor.y -= 11;
    }
  }

  // Footer page numbers
  pages.forEach((page, index) => {
    page.drawText(
      sanitize(`KasbonKu · ${invoice.invoice_number} · Halaman ${index + 1} dari ${pages.length}`),
      {
        x: MARGIN,
        y: 28,
        size: 7.5,
        font,
        color: COLORS.muted,
      },
    );
  });

  return pdf.save();
}
