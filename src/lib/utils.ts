/* ═══════════════════════════════════════════════════
   April.ink — Shared Utilities
   ═══════════════════════════════════════════════════ */

export function normalizeInvoiceRecord(invoice: Record<string, unknown>) {
  const gstAmount = Number(invoice.gst || 0);

  return {
    id: String(invoice.id || ""),
    invoice_number: String(invoice.invoice_number || ""),
    transaction_id: String(invoice.transaction_id || ""),
    client_name: String(invoice.client_name || ""),
    client_phone: String(invoice.client_phone || ""),
    subtotal: Number(invoice.subtotal || 0),
    discount: Number(invoice.discount || 0),
    gst: gstAmount,
    total: Number(invoice.total || 0),
    remarks: String(invoice.remarks || ""),
    include_gst: typeof invoice.include_gst === "boolean" ? invoice.include_gst : gstAmount > 0,
    created_at: String(invoice.created_at || new Date().toISOString()),
  };
}

export function getStockStatus(stock: number): "ok" | "low" | "out" {
  if (stock === 0) return "out";
  if (stock < 10) return "low";
  return "ok";
}

export function getStockStatusLabel(stock: number): string {
  const status = getStockStatus(stock);
  if (status === "ok") return "In Stock";
  if (status === "low") return "Low Stock";
  return "Out of Stock";
}
