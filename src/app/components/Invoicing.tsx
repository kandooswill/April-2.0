import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Plus, Trash2, Download, Share2, FileText, Loader2, History, ArrowLeft, QrCode, Pencil, Filter, X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import { Separator } from "./ui/separator";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { useAuth } from "@/app/context/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import { getMissingColumnsHelp, hasSchemaField, isMissingColumnError, isMissingRelationError } from "@/lib/supabaseSchema";
import { GST_RATE, SGST_RATE, CGST_RATE, formatCurrency, formatDate, formatDateLong } from "@/lib/constants";
import { normalizeInvoiceRecord } from "@/lib/utils";
import { toast } from "sonner";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { ClassicTemplate, ModernTemplate, CompactTemplate, FormalTemplate } from "./InvoiceTemplates";

interface InvoiceItem {
  id: string;
  name: string;
  quantity: number;
  rate: number;
}

interface SavedInvoice {
  id: string;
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
}

interface Vendor {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  gst_number: string;
}

const OPTIONAL_INVOICE_COLUMNS = ["transaction_id", "remarks", "discount", "include_gst"] as const;

function getInvoiceSchemaHelp(columns = [...OPTIONAL_INVOICE_COLUMNS]) {
  return getMissingColumnsHelp("Advanced invoice fields", "invoices", columns);
}

function getMissingInvoiceColumns(invoice: unknown) {
  return OPTIONAL_INVOICE_COLUMNS.filter((column) => !hasSchemaField(invoice, column));
}

function isMissingInvoiceColumnError(error: unknown) {
  return OPTIONAL_INVOICE_COLUMNS.some((column) => isMissingColumnError(error, "invoices", column));
}

// ─── PDF HELPERS ─────────────────────────────────────────────
function generateSinglePdf(
  inv: SavedInvoice,
  items: InvoiceItem[],
  profile: any
) {
  const doc = new jsPDF();
  const biz = profile?.business_name || "Business";

  doc.setFontSize(22);
  doc.setFont("helvetica", "bold");
  doc.text("INVOICE", 14, 22);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(biz, 14, 32);
  if (profile?.registered_address) doc.text(profile.registered_address, 14, 37);
  if (profile?.gst_number) doc.text(`GSTIN: ${profile.gst_number}`, 14, 42);

  doc.text(`Invoice: ${inv.invoice_number}`, 140, 22);
  doc.text(`Date: ${new Date(inv.created_at).toLocaleDateString("en-IN")}`, 140, 27);
  if (inv.transaction_id) doc.text(`TXN: ${inv.transaction_id}`, 140, 32);

  doc.text(`Bill To: ${inv.client_name}`, 14, 55);
  if (inv.client_phone) doc.text(`Phone: ${inv.client_phone}`, 14, 60);

  const tableRows = items.map((item, i) => [
    i + 1,
    item.name,
    item.quantity,
    `₹${item.rate.toLocaleString("en-IN")}`,
    `₹${(item.quantity * item.rate).toLocaleString("en-IN")}`,
  ]);

  autoTable(doc, {
    startY: 68,
    head: [["#", "Description", "Qty", "Rate", "Amount"]],
    body: tableRows,
    theme: "grid",
    headStyles: { fillColor: [0, 71, 255] },
    styles: { fontSize: 9 },
  });

  const finalY = (doc as any).lastAutoTable.finalY + 10;
  doc.setFontSize(10);
  doc.text(`Subtotal: ₹${Number(inv.subtotal).toLocaleString("en-IN")}`, 140, finalY);
  if (Number(inv.discount) > 0) {
    doc.text(`Discount: -₹${Number(inv.discount).toLocaleString("en-IN")}`, 140, finalY + 6);
  }
  if (inv.include_gst) {
    doc.text(`GST (18%): ₹${Number(inv.gst).toLocaleString("en-IN")}`, 140, finalY + 12);
  }
  doc.setFont("helvetica", "bold");
  doc.text(`Total: ₹${Number(inv.total).toLocaleString("en-IN")}`, 140, finalY + (inv.include_gst ? 20 : 12));

  if (inv.remarks) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(`Remarks: ${inv.remarks}`, 14, finalY + 6);
  }

  if (profile?.invoice_tc) {
    const tcY = finalY + 30;
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.text("Terms & Conditions:", 14, tcY);
    doc.setFont("helvetica", "normal");
    const lines = doc.splitTextToSize(profile.invoice_tc, 180);
    doc.text(lines, 14, tcY + 5);
  }

  return doc;
}

function generateBulkPdf(invoices: SavedInvoice[], profile: any) {
  const doc = new jsPDF();
  const biz = profile?.business_name || "Business";

  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text(`${biz} — Sales Report`, 14, 20);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text(`Generated: ${new Date().toLocaleDateString("en-IN")}`, 14, 27);
  doc.text(`Total Invoices: ${invoices.length}`, 14, 32);

  const grandTotal = invoices.reduce((s, i) => s + Number(i.total), 0);
  doc.text(`Grand Total: ₹${grandTotal.toLocaleString("en-IN")}`, 14, 37);

  const rows = invoices.map((inv) => [
    inv.invoice_number,
    new Date(inv.created_at).toLocaleDateString("en-IN"),
    inv.client_name,
    inv.include_gst ? "Yes" : "No",
    `₹${Number(inv.subtotal).toLocaleString("en-IN")}`,
    `₹${Number(inv.gst).toLocaleString("en-IN")}`,
    `₹${Number(inv.total).toLocaleString("en-IN")}`,
  ]);

  autoTable(doc, {
    startY: 44,
    head: [["Invoice #", "Date", "Client", "GST", "Subtotal", "GST Amt", "Total"]],
    body: rows,
    theme: "grid",
    headStyles: { fillColor: [0, 71, 255], fontSize: 8 },
    styles: { fontSize: 8 },
  });

  return doc;
}

export function Invoicing() {
  const { user, profile } = useAuth();
  const [view, setView] = useState<"create" | "history">("create");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [remarks, setRemarks] = useState("");
  const [discountValue, setDiscountValue] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "flat">("percent");
  const [includeGst, setIncludeGst] = useState(true);
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [currentItem, setCurrentItem] = useState({ name: "", quantity: "", rate: "" });
  const [showInvoice, setShowInvoice] = useState(false);
  const [generatedInvoice, setGeneratedInvoice] = useState<SavedInvoice | null>(null);
  const [generatedItems, setGeneratedItems] = useState<InvoiceItem[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [editingInvoiceId, setEditingInvoiceId] = useState<string | null>(null);

  // History
  const [pastInvoices, setPastInvoices] = useState<SavedInvoice[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<"all" | "gst" | "nogst">("all");
  const [deleteConfirm, setDeleteConfirm] = useState<SavedInvoice | null>(null);
  const [invoiceSchemaNotice, setInvoiceSchemaNotice] = useState<string | null>(null);
  const [dismissedInvoiceSchemaNotice, setDismissedInvoiceSchemaNotice] = useState<string | null>(null);

  // Vendors
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [showVendorPicker, setShowVendorPicker] = useState(false);
  const [vendorsAvailable, setVendorsAvailable] = useState(true);

  // Inventory for quick-add
  const [inventoryItems, setInventoryItems] = useState<{ name: string; price: number }[]>([]);

  useEffect(() => {
    if (user) {
      fetchInventoryItems();
      fetchPastInvoices();
      fetchVendors();
    }
  }, [user]);

  const fetchInventoryItems = async () => {
    const { data } = await supabase
      .from("inventory")
      .select("name, price")
      .eq("user_id", user!.id)
      .order("name");
    if (data) setInventoryItems(data);
  };

  const fetchPastInvoices = async () => {
    setLoadingHistory(true);
    const { data } = await supabase
      .from("invoices")
      .select("*")
      .eq("user_id", user!.id)
      .order("created_at", { ascending: false });
    if (data) {
      const missingColumns = data.length > 0 ? getMissingInvoiceColumns(data[0]) : [];
      setInvoiceSchemaNotice(missingColumns.length > 0 ? getInvoiceSchemaHelp(missingColumns) : null);
      setPastInvoices(data.map(normalizeInvoiceRecord));
    }
    setLoadingHistory(false);
  };

  const fetchVendors = async () => {
    const { data, error } = await supabase
      .from("vendors")
      .select("*")
      .eq("user_id", user!.id)
      .order("name");

    if (error) {
      if (isMissingRelationError(error, "vendors")) {
        setVendors([]);
        setVendorsAvailable(false);
        setShowVendorPicker(false);
      } else {
        toast.error("Failed to load vendors");
      }
      return;
    }

    setVendorsAvailable(true);
    if (data) setVendors(data);
  };

  const addItem = () => {
    if (!currentItem.name || !currentItem.quantity || !currentItem.rate) {
      toast.error("Please fill all item details");
      return;
    }
    const newItem: InvoiceItem = {
      id: crypto.randomUUID(),
      name: currentItem.name,
      quantity: parseInt(currentItem.quantity),
      rate: parseFloat(currentItem.rate),
    };
    setItems([...items, newItem]);
    setCurrentItem({ name: "", quantity: "", rate: "" });
  };

  const removeItem = (id: string) => setItems(items.filter((i) => i.id !== id));

  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.rate, 0);
  const discountNum = parseFloat(discountValue) || 0;
  const discountAmount = discountType === "percent"
    ? subtotal * (Math.min(discountNum, 100) / 100)
    : Math.min(discountNum, subtotal);
  const afterDiscount = subtotal - discountAmount;

  // Use profile tax settings
  const profileTaxType = profile?.tax_type || "sgst_cgst";
  const profileSgstRate = profile?.sgst_rate != null ? Number(profile.sgst_rate) : 9;
  const profileCgstRate = profile?.cgst_rate != null ? Number(profile.cgst_rate) : 9;
  const profileIgstRate = profile?.igst_rate != null ? Number(profile.igst_rate) : 18;
  const effectiveGstRate = profileTaxType === "igst" ? profileIgstRate : (profileSgstRate + profileCgstRate);
  const gst = includeGst ? afterDiscount * (effectiveGstRate / 100) : 0;
  const sgst = includeGst && profileTaxType === "sgst_cgst" ? afterDiscount * (profileSgstRate / 100) : 0;
  const cgst = includeGst && profileTaxType === "sgst_cgst" ? afterDiscount * (profileCgstRate / 100) : 0;
  const igst = includeGst && profileTaxType === "igst" ? afterDiscount * (profileIgstRate / 100) : 0;
  const total = afterDiscount + gst;

  const generateInvoice = async () => {
    if (!clientName) { toast.error("Please enter client name"); return; }
    if (items.length === 0) { toast.error("Please add at least one item"); return; }
    setIsSaving(true);
    try {
      const txnId = `TXN-${crypto.randomUUID().split("-")[0].toUpperCase()}`;
      const invoiceNumber = `INV-${Date.now().toString(36).toUpperCase()}`;
      let usedLegacyInvoiceSchema = false;
      const modernInvoicePayload = {
        client_name: clientName,
        client_phone: clientPhone,
        remarks: remarks || null,
        discount: discountAmount,
        include_gst: includeGst,
        subtotal,
        gst,
        total,
      };
      const legacyInvoicePayload = {
        client_name: clientName,
        client_phone: clientPhone,
        subtotal,
        gst,
        total,
      };

      if (editingInvoiceId) {
        // Update existing invoice
        const { error: updErr } = await supabase
          .from("invoices")
          .update(modernInvoicePayload)
          .eq("id", editingInvoiceId);
        if (updErr) {
          if (isMissingInvoiceColumnError(updErr)) {
            const { error: legacyUpdErr } = await supabase
              .from("invoices")
              .update(legacyInvoicePayload)
              .eq("id", editingInvoiceId);

            if (legacyUpdErr) throw legacyUpdErr;
            usedLegacyInvoiceSchema = true;
            setInvoiceSchemaNotice(getInvoiceSchemaHelp());
          } else {
            throw updErr;
          }
        } else {
          setInvoiceSchemaNotice(null);
        }

        // Replace items
        await supabase.from("invoice_items").delete().eq("invoice_id", editingInvoiceId);
        const itemsToInsert = items.map((item) => ({
          invoice_id: editingInvoiceId,
          name: item.name,
          quantity: item.quantity,
          rate: item.rate,
          amount: item.quantity * item.rate,
        }));
        await supabase.from("invoice_items").insert(itemsToInsert);

        const { data: updated } = await supabase
          .from("invoices").select("*").eq("id", editingInvoiceId).single();
        if (updated) {
          setGeneratedInvoice(normalizeInvoiceRecord({
            ...updated,
            remarks,
            discount: discountAmount,
            include_gst: includeGst,
          }));
          setGeneratedItems(items);
          setShowInvoice(true);
        }
        toast.success(
          usedLegacyInvoiceSchema
            ? "Invoice updated. Run the schema sync to save GST/discount/remarks metadata too."
            : "Invoice updated!",
        );
        setEditingInvoiceId(null);
      } else {
        // Create new invoice
        const { data: invoiceData, error: invoiceError } = await supabase
          .from("invoices")
          .insert({
            user_id: user!.id,
            invoice_number: invoiceNumber,
            transaction_id: txnId,
            ...modernInvoicePayload,
          })
          .select()
          .single();
        let savedInvoice = invoiceData;

        if (invoiceError) {
          if (isMissingInvoiceColumnError(invoiceError)) {
            const { data: legacyInvoiceData, error: legacyInvoiceError } = await supabase
              .from("invoices")
              .insert({
                user_id: user!.id,
                invoice_number: invoiceNumber,
                ...legacyInvoicePayload,
              })
              .select()
              .single();

            if (legacyInvoiceError) throw legacyInvoiceError;

            savedInvoice = legacyInvoiceData;
            usedLegacyInvoiceSchema = true;
            setInvoiceSchemaNotice(getInvoiceSchemaHelp());
          } else {
            throw invoiceError;
          }
        } else {
          setInvoiceSchemaNotice(null);
        }

        const itemsToInsert = items.map((item) => ({
          invoice_id: savedInvoice.id,
          name: item.name,
          quantity: item.quantity,
          rate: item.rate,
          amount: item.quantity * item.rate,
        }));
        await supabase.from("invoice_items").insert(itemsToInsert);

        // Deduct stock
        for (const item of items) {
          const { data: matchingItems } = await supabase
            .from("inventory")
            .select("id, stock")
            .eq("user_id", user!.id)
            .ilike("name", item.name);
          if (matchingItems && matchingItems.length > 0) {
            const invItem = matchingItems[0];
            await supabase
              .from("inventory")
              .update({ stock: Math.max(0, invItem.stock - item.quantity), updated_at: new Date().toISOString() })
              .eq("id", invItem.id);
          }
        }

        setGeneratedInvoice(normalizeInvoiceRecord({
          ...savedInvoice,
          transaction_id: txnId,
          remarks,
          discount: discountAmount,
          include_gst: includeGst,
        }));
        setGeneratedItems(items);
        setShowInvoice(true);
        toast.success(
          usedLegacyInvoiceSchema
            ? "Invoice saved. Run the schema sync to store GST/discount/remarks metadata too."
            : "Invoice saved & stock updated!",
        );
      }
      fetchPastInvoices();
    } catch (err: any) {
      toast.error(err.message || "Failed to generate invoice");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteInvoice = async () => {
    if (!deleteConfirm) return;
    try {
      // Restore stock
      const { data: delItems } = await supabase
        .from("invoice_items").select("*").eq("invoice_id", deleteConfirm.id);
      if (delItems) {
        for (const item of delItems) {
          const { data: matchingItems } = await supabase
            .from("inventory").select("id, stock").eq("user_id", user!.id).ilike("name", item.name);
          if (matchingItems && matchingItems.length > 0) {
            const invItem = matchingItems[0];
            await supabase
              .from("inventory")
              .update({ stock: invItem.stock + item.quantity, updated_at: new Date().toISOString() })
              .eq("id", invItem.id);
          }
        }
      }
      await supabase.from("invoice_items").delete().eq("invoice_id", deleteConfirm.id);
      await supabase.from("invoices").delete().eq("id", deleteConfirm.id);
      toast.success("Invoice deleted & stock restored");
      setDeleteConfirm(null);
      fetchPastInvoices();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete invoice");
    }
  };

  const handleModifyInvoice = async (inv: SavedInvoice) => {
    const { data } = await supabase.from("invoice_items").select("*").eq("invoice_id", inv.id);
    if (data) {
      setClientName(inv.client_name);
      setClientPhone(inv.client_phone || "");
      setRemarks(inv.remarks || "");
      setIncludeGst(inv.include_gst ?? true);
      setDiscountValue(Number(inv.discount) > 0 ? String(Number(inv.discount)) : "");
      setDiscountType("flat");
      setItems(data.map((d: any) => ({ id: d.id, name: d.name, quantity: d.quantity, rate: Number(d.rate) })));
      setEditingInvoiceId(inv.id);
      setView("create");
    }
  };

  const handleDownloadPdf = () => {
    if (!generatedInvoice) return;
    const doc = generateSinglePdf(generatedInvoice, generatedItems, profile);
    doc.save(`${generatedInvoice.invoice_number}.pdf`);
  };

  const handleBulkDownload = () => {
    const filtered = filteredInvoices();
    if (filtered.length === 0) { toast.error("No invoices to download"); return; }
    const doc = generateBulkPdf(filtered, profile);
    const suffix = historyFilter === "gst" ? "_with_gst" : historyFilter === "nogst" ? "_without_gst" : "_all";
    doc.save(`sales_report${suffix}.pdf`);
    toast.success(`Downloaded ${filtered.length} invoices`);
  };

  const handleShare = async () => {
    if (navigator.share && generatedInvoice) {
      try {
        await navigator.share({
          title: `Invoice ${generatedInvoice.invoice_number}`,
          text: `Invoice from ${profile?.business_name || "Business"}\nTotal: ₹${generatedInvoice.total.toLocaleString("en-IN")}`,
        });
      } catch { /* cancelled */ }
    } else {
      const upiStr = profile?.upi_vpa ? `\nUPI: ${profile.upi_vpa}` : "";
      navigator.clipboard.writeText(
        `Invoice ${generatedInvoice?.invoice_number}\nTotal: ₹${generatedInvoice?.total.toLocaleString("en-IN")}${upiStr}`
      );
      toast.success("Invoice details copied to clipboard");
    }
  };

  const viewPastInvoice = async (invoice: SavedInvoice) => {
    const { data } = await supabase.from("invoice_items").select("*").eq("invoice_id", invoice.id);
    if (data) {
      setGeneratedInvoice(invoice);
      setGeneratedItems(data.map((d: any) => ({ id: d.id, name: d.name, quantity: d.quantity, rate: Number(d.rate) })));
      setShowInvoice(true);
    }
  };

  const resetForm = () => {
    setClientName(""); setClientPhone(""); setRemarks("");
    setDiscountValue(""); setDiscountType("percent");
    setIncludeGst(true); setItems([]); setEditingInvoiceId(null);
    setCurrentItem({ name: "", quantity: "", rate: "" });
  };

  const filteredInvoices = () => {
    if (historyFilter === "gst") return pastInvoices.filter((i) => i.include_gst);
    if (historyFilter === "nogst") return pastInvoices.filter((i) => !i.include_gst);
    return pastInvoices;
  };
  const visibleInvoiceSchemaNotice = invoiceSchemaNotice && dismissedInvoiceSchemaNotice !== invoiceSchemaNotice
    ? invoiceSchemaNotice
    : null;

  const selectVendor = (v: Vendor) => {
    setClientName(v.name);
    setClientPhone(v.phone || "");
    setShowVendorPicker(false);
  };

  const upiVpa = profile?.upi_vpa || "";
  const businessLabel = profile?.business_name || "Business";
  const upiString = generatedInvoice && upiVpa
    ? `upi://pay?pa=${encodeURIComponent(upiVpa)}&pn=${encodeURIComponent(businessLabel)}&am=${generatedInvoice.total}&cu=INR&tn=Invoice ${generatedInvoice.invoice_number}`
    : "";

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  };

  // ─── INVOICE TEMPLATE RENDERERS ────────────────────────────
  const templateId = profile?.invoice_template || "classic";

  const templateProps = generatedInvoice ? {
    invoice: generatedInvoice,
    items: generatedItems,
    profile,
    upiString,
    formatDate,
  } : null;

  const renderInvoiceTemplate = () => {
    if (!templateProps) return null;
    switch (templateId) {
      case "modern": return <ModernTemplate {...templateProps} />;
      case "compact": return <CompactTemplate {...templateProps} />;
      case "formal": return <FormalTemplate {...templateProps} />;
      default: return <ClassicTemplate {...templateProps} />;
    }
  };

  return (
    <div className="p-6 md:p-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
              {view === "create" ? (editingInvoiceId ? "Modify Invoice" : "Create Invoice") : "Invoice History"}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {view === "create" ? "Generate professional invoices with UPI" : "Your past invoices"}
            </p>
          </div>
          <div className="flex gap-2">
            {editingInvoiceId && view === "create" && (
              <Button variant="ghost" onClick={resetForm} className="rounded-xl text-sm h-10 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10">
                <X className="w-4 h-4 mr-1" /> Cancel Edit
              </Button>
            )}
            <Button
              variant="ghost"
              onClick={() => { setView(view === "create" ? "history" : "create"); if (editingInvoiceId) resetForm(); }}
              className="rounded-xl text-sm h-10 bg-gray-100/80 dark:bg-white/[0.04] hover:bg-gray-200/80 dark:hover:bg-white/[0.08]"
            >
              {view === "create" ? (<><History className="w-4 h-4 mr-2" /> History</>) : (<><ArrowLeft className="w-4 h-4 mr-2" /> New Invoice</>)}
            </Button>
          </div>
        </div>

        {visibleInvoiceSchemaNotice && (
          <Alert className="mb-6 rounded-2xl border-amber-200/70 bg-amber-50 text-amber-950 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-100">
            <FileText className="h-4 w-4" />
            <AlertTitle className="flex items-center justify-between gap-3">
              <span>Schema sync needed for full invoice metadata</span>
              <button
                type="button"
                onClick={() => setDismissedInvoiceSchemaNotice(visibleInvoiceSchemaNotice)}
                className="rounded-md p-1 opacity-80 transition hover:opacity-100 hover:bg-amber-500/10"
                aria-label="Dismiss error"
              >
                <X className="h-4 w-4" />
              </button>
            </AlertTitle>
            <AlertDescription>
              <p>{visibleInvoiceSchemaNotice}</p>
              <p>Invoice creation still works, but older databases will not save discount, remarks, transaction ID, or GST-toggle metadata until the SQL sync is run.</p>
            </AlertDescription>
          </Alert>
        )}

        {view === "history" ? (
          <div className="space-y-4">
            {/* Filter bar */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex bg-gray-100/80 dark:bg-white/[0.04] rounded-xl p-0.5">
                {(["all", "gst", "nogst"] as const).map((f) => (
                  <button key={f} onClick={() => setHistoryFilter(f)}
                    className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-colors ${historyFilter === f ? "bg-white dark:bg-white/[0.1] text-gray-900 dark:text-white shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                  >{f === "all" ? "All" : f === "gst" ? "With GST" : "Without GST"}</button>
                ))}
              </div>
              <Button onClick={handleBulkDownload} variant="ghost" className="rounded-xl text-sm h-9 bg-gray-100/80 dark:bg-white/[0.04]">
                <Download className="w-4 h-4 mr-2" /> Download Report
              </Button>
            </div>

            {loadingHistory ? (
              [...Array(3)].map((_, i) => <div key={i} className="h-20 bg-gray-200/40 dark:bg-white/[0.03] rounded-2xl animate-pulse" />)
            ) : filteredInvoices().length === 0 ? (
              <div className="text-center py-16">
                <FileText className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                <p className="text-sm text-gray-500 dark:text-gray-400">No invoices found</p>
              </div>
            ) : (
              filteredInvoices().map((inv, i) => (
                <motion.div key={inv.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                  <Card className="glass-card air-shadow border-0 rounded-2xl hover:translate-y-[-1px] transition-transform">
                    <CardContent className="p-4 flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-[#0047FF]/10 dark:bg-[#4D7FFF]/10 flex items-center justify-center cursor-pointer" onClick={() => viewPastInvoice(inv)}>
                        <FileText className="w-5 h-5 text-[#0047FF] dark:text-[#4D7FFF]" />
                      </div>
                      <div className="flex-1 min-w-0 cursor-pointer" onClick={() => viewPastInvoice(inv)}>
                        <h4 className="text-sm font-bold text-gray-900 dark:text-white">{inv.invoice_number}</h4>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400">
                          {inv.client_name} • {new Date(inv.created_at).toLocaleDateString("en-IN")}
                          {!inv.include_gst && <span className="ml-1 text-amber-500">(No GST)</span>}
                        </p>
                      </div>
                      <p className="text-sm font-bold text-gray-900 dark:text-white mr-2">{formatCurrency(Number(inv.total))}</p>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => handleModifyInvoice(inv)} className="w-8 h-8 text-gray-400 hover:text-[#0047FF]" aria-label={`Edit invoice ${inv.invoice_number}`}><Pencil className="w-3.5 h-3.5" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteConfirm(inv)} className="w-8 h-8 text-gray-400 hover:text-red-500" aria-label={`Delete invoice ${inv.invoice_number}`}><Trash2 className="w-3.5 h-3.5" /></Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))
            )}
          </div>
        ) : (
          /* Invoice Creation */
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-5">
              {/* Client */}
              <Card className="glass-card air-shadow border-0 rounded-2xl">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-bold flex items-center justify-between">
                    Client Details
                    {vendorsAvailable && vendors.length > 0 && (
                      <button onClick={() => setShowVendorPicker(!showVendorPicker)} className="text-[11px] font-medium text-[#0047FF] dark:text-[#4D7FFF] hover:underline">
                        {showVendorPicker ? "Close" : "Select from Vendors"}
                      </button>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {showVendorPicker && (
                    <div className="flex flex-wrap gap-2 p-3 rounded-xl bg-gray-50/80 dark:bg-white/[0.02] border border-gray-200/40 dark:border-white/[0.04]">
                      {vendors.map((v) => (
                        <button key={v.id} onClick={() => selectVendor(v)} className="px-3 py-1.5 text-[11px] font-medium bg-[#0047FF]/[0.06] text-[#0047FF] dark:text-[#4D7FFF] rounded-lg hover:bg-[#0047FF]/[0.12] transition-colors">
                          {v.name}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="clientName" className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">Client Name</Label>
                      <Input id="clientName" value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Client name" className="mt-1.5 h-11 rounded-xl bg-white/70 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06] backdrop-blur-sm" />
                    </div>
                    <div>
                      <Label htmlFor="clientPhone" className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">Phone</Label>
                      <Input id="clientPhone" value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} placeholder="Phone number" className="mt-1.5 h-11 rounded-xl bg-white/70 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06] backdrop-blur-sm" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Items */}
              <Card className="glass-card air-shadow border-0 rounded-2xl">
                <CardHeader className="pb-3"><CardTitle className="text-sm font-bold">Items</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  {inventoryItems.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-2">
                      {inventoryItems.slice(0, 8).map((inv) => (
                        <button key={inv.name} onClick={() => setCurrentItem({ name: inv.name, quantity: "1", rate: inv.price.toString() })} className="px-3 py-1.5 text-[11px] font-medium bg-[#0047FF]/[0.06] text-[#0047FF] dark:text-[#4D7FFF] rounded-lg hover:bg-[#0047FF]/[0.12] transition-colors">{inv.name}</button>
                      ))}
                    </div>
                  )}
                  <div className="flex gap-2">
                    <Input value={currentItem.name} onChange={(e) => setCurrentItem({ ...currentItem, name: e.target.value })} placeholder="Item name" className="flex-1 h-10 rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06] text-sm" />
                    <Input type="number" value={currentItem.quantity} onChange={(e) => setCurrentItem({ ...currentItem, quantity: e.target.value })} placeholder="Qty" className="w-20 h-10 rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06] text-sm" />
                    <Input type="number" value={currentItem.rate} onChange={(e) => setCurrentItem({ ...currentItem, rate: e.target.value })} placeholder="Rate ₹" className="w-24 h-10 rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06] text-sm" />
                    <Button onClick={addItem} size="icon" className="w-10 h-10 rounded-xl bg-[#0047FF] hover:bg-[#003BD9]"><Plus className="w-4 h-4" /></Button>
                  </div>
                  <AnimatePresence>
                    {items.map((item) => (
                      <motion.div key={item.id} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 20 }} className="flex items-center justify-between p-3 rounded-xl bg-gray-50/60 dark:bg-white/[0.02]">
                        <div className="flex-1"><p className="text-sm font-medium text-gray-900 dark:text-white">{item.name}</p><p className="text-[11px] text-gray-500">{item.quantity} × {formatCurrency(item.rate)} = {formatCurrency(item.quantity * item.rate)}</p></div>
                        <Button variant="ghost" size="icon" onClick={() => removeItem(item.id)} className="w-8 h-8 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"><Trash2 className="w-3.5 h-3.5" /></Button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </CardContent>
              </Card>

              {/* Remarks */}
              <Card className="glass-card air-shadow border-0 rounded-2xl">
                <CardHeader className="pb-3"><CardTitle className="text-sm font-bold">Remarks <span className="text-gray-400 font-normal">(optional)</span></CardTitle></CardHeader>
                <CardContent>
                  <textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Payment terms, thank you note..." rows={3} className="w-full px-4 py-3 rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border border-gray-200/60 dark:border-white/[0.06] text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#0047FF]/20 focus:border-[#0047FF]/40 transition-all" />
                </CardContent>
              </Card>
            </div>

            {/* Summary */}
            <div>
              <Card className="glass-card air-shadow border-0 rounded-2xl sticky top-6">
                <CardHeader className="pb-3"><CardTitle className="text-sm font-bold">Summary</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  {/* GST Toggle */}
                  <label className="flex items-center gap-3 p-3 rounded-xl bg-gray-50/80 dark:bg-white/[0.02] border border-gray-200/40 dark:border-white/[0.04] cursor-pointer">
                    <input type="checkbox" checked={!includeGst} onChange={(e) => setIncludeGst(!e.target.checked)} className="w-4 h-4 rounded border-gray-300 text-[#0047FF] focus:ring-[#0047FF]/20" />
                    <span className="text-sm text-gray-700 dark:text-gray-300">Remove GST from this order</span>
                  </label>

                  {/* Discount */}
                  <div>
                    <Label className="text-xs uppercase tracking-wider text-gray-500">Discount</Label>
                    <div className="flex gap-2 mt-1.5">
                      <Input type="number" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} placeholder="0" className="flex-1 h-10 rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06] text-sm" />
                      <div className="flex bg-gray-100/80 dark:bg-white/[0.04] rounded-xl p-0.5">
                        <button onClick={() => setDiscountType("percent")} className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${discountType === "percent" ? "bg-white dark:bg-white/[0.1] text-gray-900 dark:text-white shadow-sm" : "text-gray-500"}`}>%</button>
                        <button onClick={() => setDiscountType("flat")} className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${discountType === "flat" ? "bg-white dark:bg-white/[0.1] text-gray-900 dark:text-white shadow-sm" : "text-gray-500"}`}>₹</button>
                      </div>
                    </div>
                  </div>
                  <Separator className="opacity-20" />
                  <div className="space-y-2.5">
                    <div className="flex justify-between text-sm"><span className="text-gray-500">Subtotal</span><span className="font-medium text-gray-900 dark:text-white">{formatCurrency(subtotal)}</span></div>
                    {discountAmount > 0 && <div className="flex justify-between text-sm"><span className="text-emerald-600">Discount{discountType === "percent" ? ` (${discountNum}%)` : ""}</span><span className="font-medium text-emerald-600">−{formatCurrency(discountAmount, { maximumFractionDigits: 2 })}</span></div>}
                    {includeGst && profileTaxType === "sgst_cgst" && (
                      <>
                        <div className="flex justify-between text-sm"><span className="text-gray-500">SGST ({profileSgstRate}%)</span><span className="font-medium text-gray-900 dark:text-white">{formatCurrency(sgst, { maximumFractionDigits: 2 })}</span></div>
                        <div className="flex justify-between text-sm"><span className="text-gray-500">CGST ({profileCgstRate}%)</span><span className="font-medium text-gray-900 dark:text-white">{formatCurrency(cgst, { maximumFractionDigits: 2 })}</span></div>
                      </>
                    )}
                    {includeGst && profileTaxType === "igst" && (
                      <div className="flex justify-between text-sm"><span className="text-gray-500">IGST ({profileIgstRate}%)</span><span className="font-medium text-gray-900 dark:text-white">{formatCurrency(igst, { maximumFractionDigits: 2 })}</span></div>
                    )}
                    <Separator className="opacity-20" />
                    <div className="flex justify-between"><span className="text-base font-bold text-gray-900 dark:text-white">Total</span><span className="text-lg font-bold bg-gradient-to-r from-[#0047FF] to-[#002299] bg-clip-text text-transparent">{formatCurrency(total, { maximumFractionDigits: 2 })}</span></div>
                  </div>
                  <motion.div whileTap={{ scale: 0.98 }}>
                    <Button onClick={generateInvoice} disabled={isSaving} className="w-full h-11 bg-gradient-to-r from-[#0047FF] to-[#002299] hover:from-[#003BD9] hover:to-[#001A80] text-white rounded-xl font-medium shadow-[0_4px_16px_-2px_rgba(0,71,255,0.4)] transition-all">
                      {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <FileText className="w-4 h-4 mr-2" />}
                      {editingInvoiceId ? "Update Invoice" : "Generate Invoice"}
                    </Button>
                  </motion.div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </motion.div>

      {/* Delete Confirm Dialog */}
      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent className="sm:max-w-sm rounded-2xl border-0 glass-card air-shadow">
          <DialogHeader>
            <DialogTitle>Delete Invoice</DialogTitle>
            <DialogDescription>Delete <strong>{deleteConfirm?.invoice_number}</strong>? Stock will be restored. This cannot be undone.</DialogDescription>
          </DialogHeader>
          <div className="flex gap-3 mt-4">
            <Button variant="ghost" onClick={() => setDeleteConfirm(null)} className="flex-1 h-10 rounded-xl">Cancel</Button>
            <Button onClick={handleDeleteInvoice} className="flex-1 h-10 rounded-xl bg-red-500 hover:bg-red-600 text-white">Delete</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Invoice Template Modal */}
      <Dialog open={showInvoice} onOpenChange={setShowInvoice}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-0 rounded-2xl border-0 shadow-[0_32px_80px_-12px_rgba(0,0,0,0.15)] dark:shadow-[0_32px_80px_-12px_rgba(0,0,0,0.6)] print:shadow-none print:max-w-full print:rounded-none">
          <DialogHeader className="sr-only"><DialogTitle>Invoice</DialogTitle><DialogDescription>Generated invoice details</DialogDescription></DialogHeader>
          {renderInvoiceTemplate()}
          {/* Action Bar */}
          <div className="px-10 py-5 flex gap-3 border-t border-gray-200/40 dark:border-white/[0.06] bg-white/50 dark:bg-white/[0.02] print:hidden">
            <Button onClick={handleDownloadPdf} className="flex-1 h-11 bg-gray-900 dark:bg-white hover:bg-gray-800 dark:hover:bg-gray-100 text-white dark:text-gray-900 rounded-xl font-medium transition-all">
              <Download className="w-4 h-4 mr-2" /> Download PDF
            </Button>
            <Button onClick={handleShare} variant="ghost" className="flex-1 h-11 rounded-xl bg-gray-100/80 dark:bg-white/[0.04] hover:bg-gray-200/80 dark:hover:bg-white/[0.08]">
              <Share2 className="w-4 h-4 mr-2" /> Share
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
