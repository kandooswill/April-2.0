import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Plus, Trash2, Download, Share2, FileText, Loader2, History, ArrowLeft, QrCode } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import { Separator } from "./ui/separator";
import { useAuth } from "@/app/context/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import { toast } from "sonner";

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
  created_at: string;
}

export function Invoicing() {
  const { user, profile } = useAuth();
  const [view, setView] = useState<"create" | "history">("create");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [remarks, setRemarks] = useState("");
  const [discountValue, setDiscountValue] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "flat">("percent");
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [currentItem, setCurrentItem] = useState({ name: "", quantity: "", rate: "" });
  const [showInvoice, setShowInvoice] = useState(false);
  const [generatedInvoice, setGeneratedInvoice] = useState<SavedInvoice | null>(null);
  const [generatedItems, setGeneratedItems] = useState<InvoiceItem[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // History
  const [pastInvoices, setPastInvoices] = useState<SavedInvoice[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Inventory for quick-add
  const [inventoryItems, setInventoryItems] = useState<{ name: string; price: number }[]>([]);

  useEffect(() => {
    if (user) {
      fetchInventoryItems();
      fetchPastInvoices();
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
    if (data) setPastInvoices(data);
    setLoadingHistory(false);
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

  const removeItem = (id: string) => {
    setItems(items.filter((item) => item.id !== id));
  };

  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.rate, 0);
  const discountNum = parseFloat(discountValue) || 0;
  const discountAmount = discountType === "percent"
    ? subtotal * (Math.min(discountNum, 100) / 100)
    : Math.min(discountNum, subtotal);
  const afterDiscount = subtotal - discountAmount;
  const gst = afterDiscount * 0.18;
  const total = afterDiscount + gst;

  const generateInvoice = async () => {
    if (!clientName) {
      toast.error("Please enter client name");
      return;
    }
    if (items.length === 0) {
      toast.error("Please add at least one item");
      return;
    }

    setIsSaving(true);
    try {
      // Generate unique IDs
      const txnId = `TXN-${crypto.randomUUID().split('-')[0].toUpperCase()}`;
      const invoiceNumber = `INV-${Date.now().toString(36).toUpperCase()}`;

      // Save invoice
      const { data: invoiceData, error: invoiceError } = await supabase
        .from("invoices")
        .insert({
          user_id: user!.id,
          invoice_number: invoiceNumber,
          transaction_id: txnId,
          client_name: clientName,
          client_phone: clientPhone,
          remarks: remarks || null,
          discount: discountAmount,
          subtotal,
          gst,
          total,
        })
        .select()
        .single();

      if (invoiceError) throw invoiceError;

      // Save invoice items
      const itemsToInsert = items.map((item) => ({
        invoice_id: invoiceData.id,
        name: item.name,
        quantity: item.quantity,
        rate: item.rate,
        amount: item.quantity * item.rate,
      }));

      const { error: itemsError } = await supabase
        .from("invoice_items")
        .insert(itemsToInsert);

      if (itemsError) throw itemsError;

      // Deduct stock from inventory for each invoiced item
      for (const item of items) {
        const { data: matchingItems } = await supabase
          .from("inventory")
          .select("id, stock")
          .eq("user_id", user!.id)
          .ilike("name", item.name);

        if (matchingItems && matchingItems.length > 0) {
          const invItem = matchingItems[0];
          const newStock = Math.max(0, invItem.stock - item.quantity);
          await supabase
            .from("inventory")
            .update({ stock: newStock, updated_at: new Date().toISOString() })
            .eq("id", invItem.id);
        }
      }

      setGeneratedInvoice(invoiceData);
      setGeneratedItems(items);
      setShowInvoice(true);
      toast.success("Invoice saved & stock updated!");

      fetchPastInvoices();
    } catch (err: any) {
      toast.error(err.message || "Failed to generate invoice");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownload = () => {
    window.print();
  };

  const handleShare = async () => {
    if (navigator.share && generatedInvoice) {
      try {
        await navigator.share({
          title: `Invoice ${generatedInvoice.invoice_number}`,
          text: `Invoice from ${profile?.business_name || "Business Hub"}\nTotal: ₹${generatedInvoice.total.toLocaleString("en-IN")}\nPay via UPI: ${profile?.upi_vpa || ""}`,
        });
      } catch {
        toast.success("Share cancelled");
      }
    } else {
      const upiStr = profile?.upi_vpa ? `\nUPI: ${profile.upi_vpa}` : "";
      navigator.clipboard.writeText(
        `Invoice ${generatedInvoice?.invoice_number}\nTotal: ₹${generatedInvoice?.total.toLocaleString("en-IN")}${upiStr}`
      );
      toast.success("Invoice details copied to clipboard");
    }
  };

  const viewPastInvoice = async (invoice: SavedInvoice) => {
    const { data } = await supabase
      .from("invoice_items")
      .select("*")
      .eq("invoice_id", invoice.id);

    if (data) {
      setGeneratedInvoice(invoice);
      setGeneratedItems(data.map((d: any) => ({
        id: d.id,
        name: d.name,
        quantity: d.quantity,
        rate: Number(d.rate),
      })));
      setShowInvoice(true);
    }
  };

  const resetForm = () => {
    setClientName("");
    setClientPhone("");
    setRemarks("");
    setDiscountValue("");
    setDiscountType("percent");
    setItems([]);
    setCurrentItem({ name: "", quantity: "", rate: "" });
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

  return (
    <div className="p-6 md:p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
              {view === "create" ? "Create Invoice" : "Invoice History"}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {view === "create" ? "Generate professional invoices with UPI" : "Your past invoices"}
            </p>
          </div>
          <Button
            variant="ghost"
            onClick={() => setView(view === "create" ? "history" : "create")}
            className="rounded-xl text-sm h-10 bg-gray-100/80 dark:bg-white/[0.04] hover:bg-gray-200/80 dark:hover:bg-white/[0.08]"
          >
            {view === "create" ? (
              <><History className="w-4 h-4 mr-2" /> History</>
            ) : (
              <><ArrowLeft className="w-4 h-4 mr-2" /> New Invoice</>
            )}
          </Button>
        </div>

        {view === "history" ? (
          <div className="space-y-3">
            {loadingHistory ? (
              [...Array(3)].map((_, i) => (
                <div key={i} className="h-20 bg-gray-200/40 dark:bg-white/[0.03] rounded-2xl animate-pulse" />
              ))
            ) : pastInvoices.length === 0 ? (
              <div className="text-center py-16">
                <FileText className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                <p className="text-sm text-gray-500 dark:text-gray-400">No invoices yet</p>
              </div>
            ) : (
              pastInvoices.map((inv, i) => (
                <motion.div
                  key={inv.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                >
                  <Card
                    className="glass-card air-shadow border-0 rounded-2xl cursor-pointer hover:translate-y-[-1px] transition-transform"
                    onClick={() => viewPastInvoice(inv)}
                  >
                    <CardContent className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-[#0047FF]/10 dark:bg-[#4D7FFF]/10 flex items-center justify-center">
                          <FileText className="w-5 h-5 text-[#0047FF] dark:text-[#4D7FFF]" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-gray-900 dark:text-white">{inv.invoice_number}</h4>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400">
                            {inv.client_name} • {new Date(inv.created_at).toLocaleDateString("en-IN")}
                            {inv.transaction_id && <span className="text-gray-400"> • {inv.transaction_id}</span>}
                          </p>
                        </div>
                      </div>
                      <p className="text-sm font-bold text-gray-900 dark:text-white">
                        ₹{Number(inv.total).toLocaleString("en-IN")}
                      </p>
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
                  <CardTitle className="text-sm font-bold">Client Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs uppercase tracking-wider text-gray-500">Client Name</Label>
                      <Input
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="Client name"
                        className="mt-1.5 h-11 rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06]"
                      />
                    </div>
                    <div>
                      <Label className="text-xs uppercase tracking-wider text-gray-500">Phone</Label>
                      <Input
                        value={clientPhone}
                        onChange={(e) => setClientPhone(e.target.value)}
                        placeholder="Phone number"
                        className="mt-1.5 h-11 rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06]"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Items */}
              <Card className="glass-card air-shadow border-0 rounded-2xl">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-bold">Items</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {inventoryItems.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-2">
                      {inventoryItems.slice(0, 8).map((inv) => (
                        <button
                          key={inv.name}
                          onClick={() => setCurrentItem({ name: inv.name, quantity: "1", rate: inv.price.toString() })}
                          className="px-3 py-1.5 text-[11px] font-medium bg-[#0047FF]/[0.06] dark:bg-[#0047FF]/10 text-[#0047FF] dark:text-[#4D7FFF] rounded-lg hover:bg-blue-100 dark:hover:bg-[#0047FF]/[0.06]0/20 transition-colors"
                        >
                          {inv.name}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <Input
                      value={currentItem.name}
                      onChange={(e) => setCurrentItem({ ...currentItem, name: e.target.value })}
                      placeholder="Item name"
                      className="flex-1 h-10 rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06] text-sm"
                    />
                    <Input
                      type="number"
                      value={currentItem.quantity}
                      onChange={(e) => setCurrentItem({ ...currentItem, quantity: e.target.value })}
                      placeholder="Qty"
                      className="w-20 h-10 rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06] text-sm"
                    />
                    <Input
                      type="number"
                      value={currentItem.rate}
                      onChange={(e) => setCurrentItem({ ...currentItem, rate: e.target.value })}
                      placeholder="Rate ₹"
                      className="w-24 h-10 rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06] text-sm"
                    />
                    <Button
                      onClick={addItem}
                      size="icon"
                      className="w-10 h-10 rounded-xl bg-[#0047FF] hover:bg-[#003BD9]"
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>

                  <AnimatePresence>
                    {items.map((item) => (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        className="flex items-center justify-between p-3 rounded-xl bg-gray-50/60 dark:bg-white/[0.02]"
                      >
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{item.name}</p>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400">
                            {item.quantity} × ₹{item.rate} = ₹{(item.quantity * item.rate).toLocaleString("en-IN")}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeItem(item.id)}
                          className="w-8 h-8 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </CardContent>
              </Card>

              {/* Remarks */}
              <Card className="glass-card air-shadow border-0 rounded-2xl">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-bold">Remarks <span className="text-gray-400 font-normal">(optional)</span></CardTitle>
                </CardHeader>
                <CardContent>
                  <textarea
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Payment terms, thank you note, or any additional notes..."
                    rows={3}
                    className="w-full px-4 py-3 rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border border-gray-200/60 dark:border-white/[0.06] text-sm text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 resize-none focus:outline-none focus:ring-2 focus:ring-[#0047FF]/20 focus:border-[#0047FF]/40 transition-all"
                  />
                </CardContent>
              </Card>
            </div>

            {/* Summary */}
            <div>
              <Card className="glass-card air-shadow border-0 rounded-2xl sticky top-6">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-bold">Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Discount input */}
                  <div>
                    <Label className="text-xs uppercase tracking-wider text-gray-500">Discount</Label>
                    <div className="flex gap-2 mt-1.5">
                      <Input
                        type="number"
                        value={discountValue}
                        onChange={(e) => setDiscountValue(e.target.value)}
                        placeholder="0"
                        className="flex-1 h-10 rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06] text-sm"
                      />
                      <div className="flex bg-gray-100/80 dark:bg-white/[0.04] rounded-xl p-0.5">
                        <button
                          onClick={() => setDiscountType("percent")}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                            discountType === "percent"
                              ? "bg-white dark:bg-white/[0.1] text-gray-900 dark:text-white shadow-sm"
                              : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                          }`}
                        >
                          %
                        </button>
                        <button
                          onClick={() => setDiscountType("flat")}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                            discountType === "flat"
                              ? "bg-white dark:bg-white/[0.1] text-gray-900 dark:text-white shadow-sm"
                              : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                          }`}
                        >
                          ₹
                        </button>
                      </div>
                    </div>
                  </div>

                  <Separator className="opacity-20" />

                  <div className="space-y-2.5">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500 dark:text-gray-400">Subtotal</span>
                      <span className="font-medium text-gray-900 dark:text-white">₹{subtotal.toLocaleString("en-IN")}</span>
                    </div>
                    {discountAmount > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-emerald-600 dark:text-emerald-400">
                          Discount{discountType === "percent" ? ` (${discountNum}%)` : ""}
                        </span>
                        <span className="font-medium text-emerald-600 dark:text-emerald-400">
                          −₹{discountAmount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500 dark:text-gray-400">GST (18%)</span>
                      <span className="font-medium text-gray-900 dark:text-white">₹{gst.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
                    </div>
                    <Separator className="opacity-20" />
                    <div className="flex justify-between">
                      <span className="text-base font-bold text-gray-900 dark:text-white">Total</span>
                      <span className="text-lg font-bold bg-gradient-to-r from-[#0047FF] to-[#002299] bg-clip-text text-transparent">
                        ₹{total.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>

                  <motion.div whileTap={{ scale: 0.98 }}>
                    <Button
                      onClick={generateInvoice}
                      disabled={isSaving}
                      className="w-full h-11 bg-gradient-to-r from-[#0047FF] to-[#002299] hover:from-[#003BD9] hover:to-[#001A80] text-white rounded-xl font-medium shadow-[0_4px_16px_-2px_rgba(0,71,255,0.4)] transition-all"
                    >
                      {isSaving ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      ) : (
                        <FileText className="w-4 h-4 mr-2" />
                      )}
                      Generate Invoice
                    </Button>
                  </motion.div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </motion.div>

      {/* ─── INVOICE TEMPLATE MODAL ─────────────────────────────────── */}
      <Dialog open={showInvoice} onOpenChange={setShowInvoice}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-0 rounded-2xl border-0 shadow-[0_32px_80px_-12px_rgba(0,0,0,0.15)] dark:shadow-[0_32px_80px_-12px_rgba(0,0,0,0.6)] print:shadow-none print:max-w-full print:rounded-none">
          <DialogHeader className="sr-only">
            <DialogTitle>Invoice</DialogTitle>
            <DialogDescription>Generated invoice details</DialogDescription>
          </DialogHeader>

          {generatedInvoice && (
            <div className="bg-[#FAFAF8] dark:bg-[#0a0a0a] print:bg-white">
              {/* ── Invoice Body ── */}
              <div className="px-10 pt-10 pb-8 print:px-12 print:pt-12">

                {/* Header: Title + Date/Number */}
                <div className="flex justify-between items-start mb-10">
                  <h1 className="text-[42px] font-black text-gray-900 dark:text-white tracking-tight leading-none">
                    Invoice
                  </h1>
                  <div className="text-right">
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                      {formatDate(generatedInvoice.created_at)}
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                      {generatedInvoice.invoice_number}
                    </p>
                    {generatedInvoice.transaction_id && (
                      <p className="text-[11px] font-mono text-gray-400 dark:text-gray-500 mt-1 px-2 py-0.5 bg-gray-100 dark:bg-white/[0.04] rounded-md inline-block">
                        {generatedInvoice.transaction_id}
                      </p>
                    )}
                  </div>
                </div>

                {/* Divider */}
                <div className="w-full h-px bg-gray-200 dark:bg-white/[0.08] mb-8" />

                {/* Billed To */}
                <div className="mb-12">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2">
                    Billed to:
                  </p>
                  <p className="text-[15px] font-semibold text-gray-900 dark:text-white">
                    {generatedInvoice.client_name}
                  </p>
                  {generatedInvoice.client_phone && (
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                      {generatedInvoice.client_phone}
                    </p>
                  )}
                </div>

                {/* Items Table */}
                <table className="w-full mb-8">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-white/[0.08]">
                      <th className="text-left pb-3 text-[11px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">
                        Description
                      </th>
                      <th className="text-right pb-3 text-[11px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">
                        Rate
                      </th>
                      <th className="text-right pb-3 text-[11px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 w-20">
                        Qty
                      </th>
                      <th className="text-right pb-3 text-[11px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {generatedItems.map((item) => (
                      <tr key={item.id} className="border-b border-gray-100 dark:border-white/[0.04]">
                        <td className="py-4 text-[14px] text-gray-900 dark:text-white">
                          {item.name}
                        </td>
                        <td className="py-4 text-[14px] text-right text-gray-600 dark:text-gray-300">
                          ₹{item.rate.toLocaleString("en-IN")}
                        </td>
                        <td className="py-4 text-[14px] text-right text-gray-600 dark:text-gray-300">
                          {item.quantity}
                        </td>
                        <td className="py-4 text-[14px] text-right font-semibold text-gray-900 dark:text-white">
                          ₹{(item.quantity * item.rate).toLocaleString("en-IN")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Totals — right-aligned like the reference */}
                <div className="flex justify-end mb-10">
                  <div className="w-64 space-y-3">
                    <div className="flex justify-between text-[14px]">
                      <span className="font-semibold text-gray-500 dark:text-gray-400">Subtotal</span>
                      <span className="font-semibold text-gray-900 dark:text-white">
                        ₹{Number(generatedInvoice.subtotal).toLocaleString("en-IN")}
                      </span>
                    </div>
                    {Number(generatedInvoice.discount) > 0 && (
                      <div className="flex justify-between text-[14px]">
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">Discount</span>
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                          −₹{Number(generatedInvoice.discount).toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-[14px]">
                      <span className="font-semibold text-gray-500 dark:text-gray-400">GST (18%)</span>
                      <span className="font-semibold text-gray-900 dark:text-white">
                        ₹{Number(generatedInvoice.gst).toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="w-full h-px bg-gray-200 dark:bg-white/[0.08]" />
                    <div className="flex justify-between text-[16px]">
                      <span className="font-bold text-gray-900 dark:text-white">Total</span>
                      <span className="font-bold text-gray-900 dark:text-white">
                        ₹{Number(generatedInvoice.total).toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Remarks */}
                {generatedInvoice.remarks && (
                  <div className="mb-10 p-4 rounded-xl bg-gray-100/60 dark:bg-white/[0.03] border border-gray-200/40 dark:border-white/[0.04]">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-1.5">
                      Remarks
                    </p>
                    <p className="text-[13px] text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                      {generatedInvoice.remarks}
                    </p>
                  </div>
                )}

                {/* UPI QR Code */}
                {upiVpa && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.2, type: "spring", stiffness: 150 }}
                    className="mb-8 p-6 rounded-2xl bg-white dark:bg-white/[0.03] border border-gray-200/60 dark:border-white/[0.06] shadow-[0_2px_12px_-4px_rgba(0,0,0,0.05)]"
                  >
                    <div className="flex items-center gap-2 mb-4">
                      <QrCode className="w-4 h-4 text-gray-500" />
                      <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">
                        Pay with UPI
                      </p>
                    </div>
                    <div className="flex items-center gap-8">
                      <div className="bg-white p-3 rounded-xl border border-gray-100 dark:border-white/[0.06]">
                        <QRCodeSVG value={upiString} size={120} level="H" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-gray-700 dark:text-gray-300 mb-1">
                          Scan with any UPI app
                        </p>
                        <p className="text-[11px] text-gray-400 dark:text-gray-500">
                          Google Pay • PhonePe • Paytm
                        </p>
                        <div className="mt-3 px-3 py-1.5 bg-gray-50 dark:bg-white/[0.03] rounded-lg inline-block">
                          <p className="text-[11px] font-mono text-gray-600 dark:text-gray-400">
                            {upiVpa}
                          </p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {!upiVpa && (
                  <div className="mb-8 rounded-xl p-3 bg-amber-50/60 dark:bg-amber-500/[0.06] border border-amber-200/30 dark:border-amber-500/10 text-center">
                    <p className="text-xs text-amber-700 dark:text-amber-400">
                      Set your UPI VPA in Settings to enable QR code payments
                    </p>
                  </div>
                )}

                {/* Divider */}
                <div className="w-full h-px bg-gray-200 dark:bg-white/[0.08] mb-8" />

                {/* Footer: Payment Info + Business Info */}
                <div className="grid grid-cols-2 gap-8">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2">
                      Payment Information
                    </p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      {profile?.business_name || "Business Hub"}
                    </p>
                    {upiVpa && (
                      <p className="text-[13px] text-gray-500 dark:text-gray-400 mt-0.5">
                        UPI: {upiVpa}
                      </p>
                    )}
                    {profile?.gst_number && (
                      <p className="text-[13px] text-gray-500 dark:text-gray-400 mt-0.5">
                        GSTIN: {profile.gst_number}
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-2">
                      {generatedInvoice.client_name}
                    </p>
                    {generatedInvoice.client_phone && (
                      <p className="text-[13px] text-gray-500 dark:text-gray-400">
                        {generatedInvoice.client_phone}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Bar */}
              <div className="px-10 py-5 flex gap-3 border-t border-gray-200/40 dark:border-white/[0.06] bg-white/50 dark:bg-white/[0.02] print:hidden">
                <Button
                  onClick={handleDownload}
                  className="flex-1 h-11 bg-gray-900 dark:bg-white hover:bg-gray-800 dark:hover:bg-gray-100 text-white dark:text-gray-900 rounded-xl font-medium transition-all"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Print / PDF
                </Button>
                <Button
                  onClick={handleShare}
                  variant="ghost"
                  className="flex-1 h-11 rounded-xl bg-gray-100/80 dark:bg-white/[0.04] hover:bg-gray-200/80 dark:hover:bg-white/[0.08]"
                >
                  <Share2 className="w-4 h-4 mr-2" />
                  Share
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}