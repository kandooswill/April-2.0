import type { ReactNode } from "react";
import { QRCodeSVG } from "qrcode.react";
import { QrCode } from "lucide-react";
import { GST_RATE, SGST_RATE, CGST_RATE, formatCurrency } from "@/lib/constants";

interface TemplateProps {
  invoice: {
    invoice_number: string;
    transaction_id: string;
    client_name: string;
    client_phone: string;
    subtotal: number;
    discount: number;
    gst: number;
    total: number;
    remarks: string;
    include_gst: boolean;
    created_at: string;
  };
  items: { id: string; name: string; quantity: number; rate: number }[];
  profile: any;
  upiString: string;
  formatDate: (d: string) => string;
}

const TcBlock = ({ tc }: { tc?: string }) =>
  tc ? (
    <div className="mb-8 p-4 rounded-xl bg-gray-100/60 dark:bg-white/[0.03] border border-gray-200/40 dark:border-white/[0.04]">
      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-1.5">Terms & Conditions</p>
      <p className="text-[11px] text-gray-600 dark:text-gray-400 leading-relaxed whitespace-pre-wrap">{tc}</p>
    </div>
  ) : null;

const UpiBlock = ({ upiString, upiVpa }: { upiString: string; upiVpa: string }) =>
  upiVpa ? (
    <div className="mb-8 p-5 rounded-2xl bg-white dark:bg-white/[0.03] border border-gray-200/60 dark:border-white/[0.06] shadow-[0_2px_12px_-4px_rgba(0,0,0,0.05)]">
      <div className="flex items-center gap-2 mb-3">
        <QrCode className="w-4 h-4 text-gray-500" />
        <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">Pay with UPI</p>
      </div>
      <div className="flex items-center gap-6">
        <div className="bg-white p-2.5 rounded-xl border border-gray-100 dark:border-white/[0.06]">
          <QRCodeSVG value={upiString} size={100} level="H" />
        </div>
        <div>
          <p className="text-sm text-gray-700 dark:text-gray-300">Scan with any UPI app</p>
          <p className="text-[11px] text-gray-400 mt-0.5">Google Pay • PhonePe • Paytm</p>
          <div className="mt-2 px-3 py-1.5 bg-gray-50 dark:bg-white/[0.03] rounded-lg inline-block">
            <p className="text-[11px] font-mono text-gray-600 dark:text-gray-400">{upiVpa}</p>
          </div>
        </div>
      </div>
    </div>
  ) : null;

// ─── CLASSIC ───────────────────────────────────────────────
export function ClassicTemplate({ invoice: inv, items, profile, upiString, formatDate }: TemplateProps) {
  const taxType = profile?.tax_type || "sgst_cgst";
  const sgstRate = profile?.sgst_rate != null ? Number(profile.sgst_rate) : 9;
  const cgstRate = profile?.cgst_rate != null ? Number(profile.cgst_rate) : 9;
  const igstRate = profile?.igst_rate != null ? Number(profile.igst_rate) : 18;
  const totalTaxRate = taxType === "igst" ? igstRate : (sgstRate + cgstRate);

  return (
    <div className="bg-[#FAFAF8] dark:bg-[#0a0a0a] print:bg-white">
      <div className="px-10 pt-10 pb-8 print:px-12 print:pt-12">
        <div className="flex justify-between items-start mb-10">
          <h1 className="text-[42px] font-black text-gray-900 dark:text-white tracking-tight leading-none">Invoice</h1>
          <div className="text-right">
            <p className="text-sm text-gray-600 dark:text-gray-300">{formatDate(inv.created_at)}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{inv.invoice_number}</p>
            {inv.transaction_id && (
              <p className="text-[11px] font-mono text-gray-400 dark:text-gray-500 mt-1 px-2 py-0.5 bg-gray-100 dark:bg-white/[0.04] rounded-md inline-block">{inv.transaction_id}</p>
            )}
          </div>
        </div>
        <div className="w-full h-px bg-gray-200 dark:bg-white/[0.08] mb-8" />
        <div className="mb-12">
          <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2">Billed to:</p>
          <p className="text-[15px] font-semibold text-gray-900 dark:text-white">{inv.client_name}</p>
          {inv.client_phone && <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{inv.client_phone}</p>}
        </div>
        <table className="w-full mb-8">
          <thead><tr className="border-b border-gray-200 dark:border-white/[0.08]">
            <th className="text-left pb-3 text-[11px] font-bold uppercase tracking-widest text-gray-400">Description</th>
            <th className="text-right pb-3 text-[11px] font-bold uppercase tracking-widest text-gray-400">Rate</th>
            <th className="text-right pb-3 text-[11px] font-bold uppercase tracking-widest text-gray-400 w-20">Qty</th>
            <th className="text-right pb-3 text-[11px] font-bold uppercase tracking-widest text-gray-400">Amount</th>
          </tr></thead>
          <tbody>{items.map((item) => (
            <tr key={item.id} className="border-b border-gray-100 dark:border-white/[0.04]">
              <td className="py-4 text-[14px] text-gray-900 dark:text-white">{item.name}</td>
              <td className="py-4 text-[14px] text-right text-gray-600 dark:text-gray-300">{formatCurrency(item.rate)}</td>
              <td className="py-4 text-[14px] text-right text-gray-600 dark:text-gray-300">{item.quantity}</td>
              <td className="py-4 text-[14px] text-right font-semibold text-gray-900 dark:text-white">{formatCurrency(item.quantity * item.rate)}</td>
            </tr>
          ))}</tbody>
        </table>
        <div className="flex justify-end mb-10">
          <div className="w-64 space-y-3">
            <div className="flex justify-between text-[14px]"><span className="font-semibold text-gray-500">Subtotal</span><span className="font-semibold text-gray-900 dark:text-white">{formatCurrency(Number(inv.subtotal))}</span></div>
            {Number(inv.discount) > 0 && <div className="flex justify-between text-[14px]"><span className="font-semibold text-emerald-600">Discount</span><span className="font-semibold text-emerald-600">−{formatCurrency(Number(inv.discount), { maximumFractionDigits: 2 })}</span></div>}
            {inv.include_gst && taxType === "sgst_cgst" && (
              <>
                <div className="flex justify-between text-[14px]"><span className="font-semibold text-gray-500">SGST ({sgstRate}%)</span><span className="font-semibold text-gray-900 dark:text-white">{formatCurrency(Number(inv.subtotal) - Number(inv.discount) * (sgstRate / totalTaxRate), { maximumFractionDigits: 2 })}</span></div>
                <div className="flex justify-between text-[14px]"><span className="font-semibold text-gray-500">CGST ({cgstRate}%)</span><span className="font-semibold text-gray-900 dark:text-white">{formatCurrency(Number(inv.gst), { maximumFractionDigits: 2 })}</span></div>
              </>
            )}
            {inv.include_gst && taxType === "igst" && (
              <div className="flex justify-between text-[14px]"><span className="font-semibold text-gray-500">IGST ({igstRate}%)</span><span className="font-semibold text-gray-900 dark:text-white">{formatCurrency(Number(inv.gst), { maximumFractionDigits: 2 })}</span></div>
            )}
            <div className="w-full h-px bg-gray-200 dark:bg-white/[0.08]" />
            <div className="flex justify-between text-[16px]"><span className="font-bold text-gray-900 dark:text-white">Total</span><span className="font-bold text-gray-900 dark:text-white">{formatCurrency(Number(inv.total), { maximumFractionDigits: 2 })}</span></div>
          </div>
        </div>
        {inv.remarks && (
          <div className="mb-8 p-4 rounded-xl bg-gray-100/60 dark:bg-white/[0.03] border border-gray-200/40 dark:border-white/[0.04]">
            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1.5">Remarks</p>
            <p className="text-[13px] text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">{inv.remarks}</p>
          </div>
        )}
        <UpiBlock upiString={upiString} upiVpa={profile?.upi_vpa || ""} />
        <TcBlock tc={profile?.invoice_tc} />
        <div className="w-full h-px bg-gray-200 dark:bg-white/[0.08] mb-8" />
        <div className="grid grid-cols-2 gap-8">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-2">Payment Information</p>
            <p className="text-sm font-semibold text-gray-900 dark:text-white">{profile?.business_name || "Business"}</p>
            {profile?.registered_address && <p className="text-[12px] text-gray-500 mt-0.5">{profile.registered_address}</p>}
            {profile?.gst_number && <p className="text-[13px] text-gray-500 mt-0.5">GSTIN: {profile.gst_number}</p>}
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-2">{inv.client_name}</p>
            {inv.client_phone && <p className="text-[13px] text-gray-500">{inv.client_phone}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── MODERN ────────────────────────────────────────────────
export function ModernTemplate({ invoice: inv, items, profile, upiString, formatDate }: TemplateProps) {
  const taxType = profile?.tax_type || "sgst_cgst";
  const sgstRate = profile?.sgst_rate != null ? Number(profile.sgst_rate) : 9;
  const cgstRate = profile?.cgst_rate != null ? Number(profile.cgst_rate) : 9;
  const igstRate = profile?.igst_rate != null ? Number(profile.igst_rate) : 18;

  return (
    <div className="bg-white dark:bg-[#0a0a0a] print:bg-white">
      {/* Gradient Header */}
      <div className="bg-gradient-to-r from-[#0047FF] to-[#002299] px-10 py-8 text-white">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-black tracking-tight">INVOICE</h1>
            <p className="text-blue-200 text-sm mt-1">{profile?.business_name || "Business"}</p>
            {profile?.registered_address && <p className="text-blue-300 text-[11px] mt-0.5">{profile.registered_address}</p>}
          </div>
          <div className="text-right">
            <p className="text-lg font-bold">{inv.invoice_number}</p>
            <p className="text-blue-200 text-sm">{formatDate(inv.created_at)}</p>
            {inv.transaction_id && <p className="text-blue-300 text-[11px] font-mono mt-1">{inv.transaction_id}</p>}
          </div>
        </div>
      </div>
      <div className="px-10 py-8">
        <div className="mb-8 p-4 rounded-xl bg-gray-50 dark:bg-white/[0.03] border border-gray-100 dark:border-white/[0.06]">
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1">Billed To</p>
          <p className="text-base font-semibold text-gray-900 dark:text-white">{inv.client_name}</p>
          {inv.client_phone && <p className="text-sm text-gray-500">{inv.client_phone}</p>}
        </div>
        <div className="space-y-2 mb-8">
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between p-3.5 rounded-xl bg-gray-50/80 dark:bg-white/[0.02] border border-gray-100/60 dark:border-white/[0.04]">
              <div><p className="text-sm font-medium text-gray-900 dark:text-white">{item.name}</p><p className="text-[11px] text-gray-500">{item.quantity} × {formatCurrency(item.rate)}</p></div>
              <p className="text-sm font-bold text-gray-900 dark:text-white">{formatCurrency(item.quantity * item.rate)}</p>
            </div>
          ))}
        </div>
        <div className="flex justify-end mb-8">
          <div className="w-64 p-4 rounded-xl bg-gray-50 dark:bg-white/[0.03] space-y-2">
            <div className="flex justify-between text-sm"><span className="text-gray-500">Subtotal</span><span className="font-medium">{formatCurrency(Number(inv.subtotal))}</span></div>
            {Number(inv.discount) > 0 && <div className="flex justify-between text-sm"><span className="text-emerald-600">Discount</span><span className="text-emerald-600">−{formatCurrency(Number(inv.discount), { maximumFractionDigits: 2 })}</span></div>}
            {inv.include_gst && taxType === "sgst_cgst" && (
              <>
                <div className="flex justify-between text-sm"><span className="text-gray-500">SGST ({sgstRate}%)</span><span className="font-medium">{formatCurrency(Number(inv.gst) / 2, { maximumFractionDigits: 2 })}</span></div>
                <div className="flex justify-between text-sm"><span className="text-gray-500">CGST ({cgstRate}%)</span><span className="font-medium">{formatCurrency(Number(inv.gst) / 2, { maximumFractionDigits: 2 })}</span></div>
              </>
            )}
            {inv.include_gst && taxType === "igst" && (
              <div className="flex justify-between text-sm"><span className="text-gray-500">IGST ({igstRate}%)</span><span className="font-medium">{formatCurrency(Number(inv.gst), { maximumFractionDigits: 2 })}</span></div>
            )}
            <div className="h-px bg-gray-200 dark:bg-white/[0.08]" />
            <div className="flex justify-between text-base"><span className="font-bold">Total</span><span className="font-bold text-[#0047FF]">{formatCurrency(Number(inv.total), { maximumFractionDigits: 2 })}</span></div>
          </div>
        </div>
        {inv.remarks && <div className="mb-6 p-3 rounded-xl bg-amber-50/60 dark:bg-amber-500/[0.06] border border-amber-200/30"><p className="text-[10px] font-bold uppercase text-amber-600 mb-1">Remarks</p><p className="text-[12px] text-amber-800 dark:text-amber-300 whitespace-pre-wrap">{inv.remarks}</p></div>}
        <UpiBlock upiString={upiString} upiVpa={profile?.upi_vpa || ""} />
        <TcBlock tc={profile?.invoice_tc} />
        {profile?.gst_number && <p className="text-[11px] text-gray-400 text-center">GSTIN: {profile.gst_number}</p>}
      </div>
    </div>
  );
}

// ─── COMPACT ───────────────────────────────────────────────
export function CompactTemplate({ invoice: inv, items, profile, upiString, formatDate }: TemplateProps) {
  const taxType = profile?.tax_type || "sgst_cgst";
  const sgstRate = profile?.sgst_rate != null ? Number(profile.sgst_rate) : 9;
  const cgstRate = profile?.cgst_rate != null ? Number(profile.cgst_rate) : 9;
  const igstRate = profile?.igst_rate != null ? Number(profile.igst_rate) : 18;

  return (
    <div className="bg-white dark:bg-[#0a0a0a] print:bg-white text-[12px]">
      <div className="px-8 pt-6 pb-4">
        <div className="flex justify-between items-start mb-4 border-b border-gray-300 dark:border-white/[0.1] pb-4">
          <div>
            <p className="text-base font-black text-gray-900 dark:text-white">{profile?.business_name || "Business"}</p>
            {profile?.registered_address && <p className="text-gray-500 mt-0.5">{profile.registered_address}</p>}
            {profile?.gst_number && <p className="text-gray-500">GSTIN: {profile.gst_number}</p>}
          </div>
          <div className="text-right">
            <p className="font-bold text-gray-900 dark:text-white">{inv.invoice_number}</p>
            <p className="text-gray-500">{formatDate(inv.created_at)}</p>
            {inv.transaction_id && <p className="font-mono text-gray-400 text-[10px]">{inv.transaction_id}</p>}
          </div>
        </div>
        <div className="mb-4"><span className="text-gray-500">Bill To: </span><span className="font-semibold text-gray-900 dark:text-white">{inv.client_name}</span>{inv.client_phone && <span className="text-gray-500"> | {inv.client_phone}</span>}</div>
        <table className="w-full mb-4 border border-gray-300 dark:border-white/[0.1]">
          <thead><tr className="bg-gray-100 dark:bg-white/[0.04]">
            <th className="border border-gray-300 dark:border-white/[0.1] px-2 py-1.5 text-left font-bold">#</th>
            <th className="border border-gray-300 dark:border-white/[0.1] px-2 py-1.5 text-left font-bold">Item</th>
            <th className="border border-gray-300 dark:border-white/[0.1] px-2 py-1.5 text-right font-bold">Qty</th>
            <th className="border border-gray-300 dark:border-white/[0.1] px-2 py-1.5 text-right font-bold">Rate</th>
            <th className="border border-gray-300 dark:border-white/[0.1] px-2 py-1.5 text-right font-bold">Amount</th>
          </tr></thead>
          <tbody>{items.map((item, i) => (
            <tr key={item.id}>
              <td className="border border-gray-300 dark:border-white/[0.1] px-2 py-1.5">{i + 1}</td>
              <td className="border border-gray-300 dark:border-white/[0.1] px-2 py-1.5">{item.name}</td>
              <td className="border border-gray-300 dark:border-white/[0.1] px-2 py-1.5 text-right">{item.quantity}</td>
              <td className="border border-gray-300 dark:border-white/[0.1] px-2 py-1.5 text-right">{formatCurrency(item.rate)}</td>
              <td className="border border-gray-300 dark:border-white/[0.1] px-2 py-1.5 text-right font-medium">{formatCurrency(item.quantity * item.rate)}</td>
            </tr>
          ))}</tbody>
        </table>
        <div className="flex justify-end mb-4">
          <div className="w-52 space-y-1">
            <div className="flex justify-between"><span>Subtotal</span><span>{formatCurrency(Number(inv.subtotal))}</span></div>
            {Number(inv.discount) > 0 && <div className="flex justify-between text-emerald-600"><span>Discount</span><span>−{formatCurrency(Number(inv.discount), { maximumFractionDigits: 2 })}</span></div>}
            {inv.include_gst && taxType === "sgst_cgst" && (
              <>
                <div className="flex justify-between"><span>SGST ({sgstRate}%)</span><span>{formatCurrency(Number(inv.gst) / 2, { maximumFractionDigits: 2 })}</span></div>
                <div className="flex justify-between"><span>CGST ({cgstRate}%)</span><span>{formatCurrency(Number(inv.gst) / 2, { maximumFractionDigits: 2 })}</span></div>
              </>
            )}
            {inv.include_gst && taxType === "igst" && (
              <div className="flex justify-between"><span>IGST ({igstRate}%)</span><span>{formatCurrency(Number(inv.gst), { maximumFractionDigits: 2 })}</span></div>
            )}
            <div className="h-px bg-gray-300 dark:bg-white/[0.1]" />
            <div className="flex justify-between font-bold text-[13px]"><span>Total</span><span>{formatCurrency(Number(inv.total), { maximumFractionDigits: 2 })}</span></div>
          </div>
        </div>
        {inv.remarks && <p className="text-[11px] text-gray-500 mb-3">Remarks: {inv.remarks}</p>}
        <UpiBlock upiString={upiString} upiVpa={profile?.upi_vpa || ""} />
        <TcBlock tc={profile?.invoice_tc} />
      </div>
    </div>
  );
}

// ─── FORMAL (matches Raju's reference) ─────────────────────
export function FormalTemplate({ invoice: inv, items, profile, upiString, formatDate }: TemplateProps) {
  const taxType = profile?.tax_type || "sgst_cgst";
  const sgstRate = profile?.sgst_rate != null ? Number(profile.sgst_rate) : 9;
  const cgstRate = profile?.cgst_rate != null ? Number(profile.cgst_rate) : 9;
  const igstRate = profile?.igst_rate != null ? Number(profile.igst_rate) : 18;
  const afterDiscount = Number(inv.subtotal) - Number(inv.discount);
  const sgst = inv.include_gst && taxType === "sgst_cgst" ? afterDiscount * (sgstRate / 100) : 0;
  const cgst = inv.include_gst && taxType === "sgst_cgst" ? afterDiscount * (cgstRate / 100) : 0;
  const igst = inv.include_gst && taxType === "igst" ? afterDiscount * (igstRate / 100) : 0;
  return (
    <div className="bg-white dark:bg-[#0a0a0a] print:bg-white">
      <div className="px-8 pt-6 pb-4">
        {/* Header with border */}
        <div className="border-2 border-gray-800 dark:border-white/[0.2] p-4 mb-0">
          <div className="flex justify-between">
            <div>
              <h1 className="text-xl font-black text-gray-900 dark:text-white">{profile?.business_name || "Business"}</h1>
              {profile?.registered_address && <p className="text-[11px] text-gray-600 dark:text-gray-400 mt-1 max-w-[250px]">{profile.registered_address}</p>}
            </div>
            <div className="text-right">
              {profile?.gst_number && <p className="text-[11px] font-mono text-gray-700 dark:text-gray-300">GSTIN: {profile.gst_number}</p>}
              <p className="text-sm font-bold text-gray-900 dark:text-white mt-2">Invoice No.: {inv.invoice_number}</p>
              <p className="text-[12px] text-gray-600 dark:text-gray-400">Date: {formatDate(inv.created_at)}</p>
            </div>
          </div>
        </div>
        <div className="border-x-2 border-gray-800 dark:border-white/[0.2] px-4 py-3">
          <p className="text-[12px]"><span className="font-bold">M/S:</span> {inv.client_name}</p>
          {inv.client_phone && <p className="text-[12px]"><span className="font-bold">Ph.No.:</span> {inv.client_phone}</p>}
          {inv.transaction_id && <p className="text-[12px]"><span className="font-bold">TXN:</span> {inv.transaction_id}</p>}
        </div>
        {/* Items table with SGST/CGST */}
        <table className="w-full border-2 border-gray-800 dark:border-white/[0.2] text-[12px]">
          <thead><tr className="bg-gray-100 dark:bg-white/[0.04]">
            <th className="border border-gray-800 dark:border-white/[0.2] px-2 py-2 text-left w-8">Sn.</th>
            <th className="border border-gray-800 dark:border-white/[0.2] px-2 py-2 text-left">Item Description</th>
            <th className="border border-gray-800 dark:border-white/[0.2] px-2 py-2 text-right w-12">Qty</th>
            <th className="border border-gray-800 dark:border-white/[0.2] px-2 py-2 text-right">Rate</th>
            <th className="border border-gray-800 dark:border-white/[0.2] px-2 py-2 text-right">Amount</th>
            {inv.include_gst && taxType === "sgst_cgst" && <>
              <th className="border border-gray-800 dark:border-white/[0.2] px-2 py-2 text-right">SGST ({sgstRate}%)</th>
              <th className="border border-gray-800 dark:border-white/[0.2] px-2 py-2 text-right">CGST ({cgstRate}%)</th>
            </>}
            {inv.include_gst && taxType === "igst" && (
              <th className="border border-gray-800 dark:border-white/[0.2] px-2 py-2 text-right">IGST ({igstRate}%)</th>
            )}
            <th className="border border-gray-800 dark:border-white/[0.2] px-2 py-2 text-right">Net Amt.</th>
          </tr></thead>
          <tbody>{items.map((item, i) => {
            const amt = item.quantity * item.rate;
            const itemTaxRate = taxType === "sgst_cgst" ? sgstRate / 100 : igstRate / 100;
            const itemTax = inv.include_gst ? amt * itemTaxRate : 0;
            return (
              <tr key={item.id}>
                <td className="border border-gray-800 dark:border-white/[0.2] px-2 py-2">{i + 1}</td>
                <td className="border border-gray-800 dark:border-white/[0.2] px-2 py-2">{item.name}</td>
                <td className="border border-gray-800 dark:border-white/[0.2] px-2 py-2 text-right">{item.quantity}</td>
                <td className="border border-gray-800 dark:border-white/[0.2] px-2 py-2 text-right">{formatCurrency(item.rate)}</td>
                <td className="border border-gray-800 dark:border-white/[0.2] px-2 py-2 text-right">{formatCurrency(amt)}</td>
                {inv.include_gst && taxType === "sgst_cgst" && <>
                  <td className="border border-gray-800 dark:border-white/[0.2] px-2 py-2 text-right">{formatCurrency(itemTax, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  <td className="border border-gray-800 dark:border-white/[0.2] px-2 py-2 text-right">{formatCurrency(itemTax, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                </>}
                {inv.include_gst && taxType === "igst" && (
                  <td className="border border-gray-800 dark:border-white/[0.2] px-2 py-2 text-right">{formatCurrency(itemTax, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                )}
                <td className="border border-gray-800 dark:border-white/[0.2] px-2 py-2 text-right font-bold">{formatCurrency(amt + itemTax * (taxType === "sgst_cgst" ? 2 : 1), { maximumFractionDigits: 2 })}</td>
              </tr>
            );
          })}</tbody>
        </table>
        {/* Totals box */}
        <div className="border-x-2 border-b-2 border-gray-800 dark:border-white/[0.2] p-4">
          <div className="flex justify-between">
            <div>
              <p className="text-[11px] text-gray-600"><strong>Total Qty:</strong> {items.reduce((s, i) => s + i.quantity, 0)}</p>
              {inv.remarks && <p className="text-[11px] text-gray-500 mt-1">Remarks: {inv.remarks}</p>}
            </div>
            <div className="w-56 space-y-1 text-[12px]">
              <div className="flex justify-between"><span>Sub Total</span><span>{formatCurrency(Number(inv.subtotal))}</span></div>
              {Number(inv.discount) > 0 && <div className="flex justify-between text-emerald-600"><span>Discount</span><span>−{formatCurrency(Number(inv.discount), { maximumFractionDigits: 2 })}</span></div>}
              {inv.include_gst && taxType === "sgst_cgst" && (
                <>
                  <div className="flex justify-between"><span>SGST ({sgstRate}%)</span><span>{formatCurrency(sgst, { maximumFractionDigits: 2 })}</span></div>
                  <div className="flex justify-between"><span>CGST ({cgstRate}%)</span><span>{formatCurrency(cgst, { maximumFractionDigits: 2 })}</span></div>
                </>
              )}
              {inv.include_gst && taxType === "igst" && (
                <div className="flex justify-between"><span>IGST ({igstRate}%)</span><span>{formatCurrency(igst, { maximumFractionDigits: 2 })}</span></div>
              )}
              <div className="h-px bg-gray-800 dark:bg-white/[0.2]" />
              <div className="flex justify-between font-black text-[14px]"><span>GRAND TOTAL</span><span>{formatCurrency(Number(inv.total), { maximumFractionDigits: 2 })}</span></div>
            </div>
          </div>
        </div>
        {/* T&C */}
        {profile?.invoice_tc && (
          <div className="border-x-2 border-b-2 border-gray-800 dark:border-white/[0.2] p-4">
            <p className="text-[10px] font-bold underline mb-1">Terms & Conditions</p>
            <p className="text-[10px] text-gray-600 dark:text-gray-400 whitespace-pre-wrap">{profile.invoice_tc}</p>
          </div>
        )}
        <div className="mt-4">
          <UpiBlock upiString={upiString} upiVpa={profile?.upi_vpa || ""} />
        </div>
      </div>
    </div>
  );
}
