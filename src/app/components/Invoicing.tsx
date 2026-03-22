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
  client_name: string;
  client_phone: string;
  subtotal: number;
  gst: number;
  total: number;
  created_at: string;
}

export function Invoicing() {
  const { user, profile } = useAuth();
  const [view, setView] = useState<"create" | "history">("create");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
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
  const gst = subtotal * 0.18;
  const total = subtotal + gst;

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
      const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`;

      // Save invoice
      const { data: invoiceData, error: invoiceError } = await supabase
        .from("invoices")
        .insert({
          user_id: user!.id,
          invoice_number: invoiceNumber,
          client_name: clientName,
          client_phone: clientPhone,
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
        // Find matching inventory item by name (case-insensitive)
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

      // Refresh history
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
      const upiStr = profile?.upi_vpa
        ? `\nUPI: ${profile.upi_vpa}`
        : "";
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
      setGeneratedItems(data.map((d) => ({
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
    setItems([]);
    setCurrentItem({ name: "", quantity: "", rate: "" });
  };

  // UPI string
  const upiVpa = profile?.upi_vpa || "";
  const businessLabel = profile?.business_name || "Business";
  const upiString = generatedInvoice && upiVpa
    ? `upi://pay?pa=${encodeURIComponent(upiVpa)}&pn=${encodeURIComponent(businessLabel)}&am=${generatedInvoice.total}&cu=INR&tn=Invoice ${generatedInvoice.invoice_number}`
    : "";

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
          /* Invoice History */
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
                        <div className="w-10 h-10 rounded-xl bg-blue-500/10 dark:bg-blue-400/10 flex items-center justify-center">
                          <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-gray-900 dark:text-white">{inv.invoice_number}</h4>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400">
                            {inv.client_name} • {new Date(inv.created_at).toLocaleDateString("en-IN")}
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
                  {/* Quick-add from inventory */}
                  {inventoryItems.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-2">
                      {inventoryItems.slice(0, 8).map((inv) => (
                        <button
                          key={inv.name}
                          onClick={() => setCurrentItem({ name: inv.name, quantity: "1", rate: inv.price.toString() })}
                          className="px-3 py-1.5 text-[11px] font-medium bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-500/20 transition-colors"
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
                      className="w-10 h-10 rounded-xl bg-blue-600 hover:bg-blue-700"
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>

                  {/* Items list */}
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
            </div>

            {/* Summary */}
            <div>
              <Card className="glass-card air-shadow border-0 rounded-2xl sticky top-6">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-bold">Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500 dark:text-gray-400">Subtotal</span>
                      <span className="font-medium text-gray-900 dark:text-white">₹{subtotal.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500 dark:text-gray-400">GST (18%)</span>
                      <span className="font-medium text-gray-900 dark:text-white">₹{gst.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
                    </div>
                    <Separator className="opacity-20" />
                    <div className="flex justify-between">
                      <span className="text-base font-bold text-gray-900 dark:text-white">Total</span>
                      <span className="text-lg font-bold bg-gradient-to-r from-blue-600 to-blue-700 bg-clip-text text-transparent">
                        ₹{total.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>

                  <motion.div whileTap={{ scale: 0.98 }}>
                    <Button
                      onClick={generateInvoice}
                      disabled={isSaving}
                      className="w-full h-11 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl font-medium shadow-[0_4px_16px_-2px_rgba(59,130,246,0.4)] transition-all"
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

      {/* Generated Invoice Modal */}
      <Dialog open={showInvoice} onOpenChange={setShowInvoice}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border-0 glass-card air-shadow print:shadow-none print:border print:max-w-full">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Invoice</DialogTitle>
            <DialogDescription className="sr-only">Generated invoice details</DialogDescription>
          </DialogHeader>

          {generatedInvoice && (
            <div className="space-y-5 mt-2">
              {/* Header */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center pb-4 border-b border-gray-200/40 dark:border-white/[0.06]"
              >
                <h2 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">
                  {profile?.business_name || "Business Hub"}
                </h2>
                {profile?.gst_number && (
                  <p className="text-[11px] text-gray-400 mt-1">GSTIN: {profile.gst_number}</p>
                )}
                <div className="flex justify-center gap-6 mt-3 text-[11px] text-gray-500 dark:text-gray-400">
                  <span>{generatedInvoice.invoice_number}</span>
                  <span>{new Date(generatedInvoice.created_at).toLocaleDateString("en-IN")}</span>
                </div>
              </motion.div>

              {/* Client */}
              <div className="px-1">
                <p className="text-[10px] uppercase tracking-widest text-gray-400 mb-1">Bill To</p>
                <p className="text-sm font-bold text-gray-900 dark:text-white">{generatedInvoice.client_name}</p>
                {generatedInvoice.client_phone && (
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">{generatedInvoice.client_phone}</p>
                )}
              </div>

              {/* Items table */}
              <div className="rounded-xl overflow-hidden border border-gray-200/40 dark:border-white/[0.06]">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50/80 dark:bg-white/[0.02]">
                      <th className="px-4 py-2.5 text-left text-[10px] uppercase tracking-wider font-medium text-gray-500">Item</th>
                      <th className="px-3 py-2.5 text-center text-[10px] uppercase tracking-wider font-medium text-gray-500">Qty</th>
                      <th className="px-3 py-2.5 text-right text-[10px] uppercase tracking-wider font-medium text-gray-500">Rate</th>
                      <th className="px-4 py-2.5 text-right text-[10px] uppercase tracking-wider font-medium text-gray-500">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {generatedItems.map((item, i) => (
                      <tr key={item.id} className="border-t border-gray-100/60 dark:border-white/[0.03]">
                        <td className="px-4 py-2.5 text-sm text-gray-900 dark:text-white">{item.name}</td>
                        <td className="px-3 py-2.5 text-sm text-center text-gray-700 dark:text-gray-300">{item.quantity}</td>
                        <td className="px-3 py-2.5 text-sm text-right text-gray-700 dark:text-gray-300">₹{item.rate}</td>
                        <td className="px-4 py-2.5 text-sm text-right font-medium text-gray-900 dark:text-white">
                          ₹{(item.quantity * item.rate).toLocaleString("en-IN")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="space-y-2 px-1">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Subtotal</span>
                  <span className="font-medium text-gray-900 dark:text-white">₹{Number(generatedInvoice.subtotal).toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">GST (18%)</span>
                  <span className="font-medium text-gray-900 dark:text-white">₹{Number(generatedInvoice.gst).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</span>
                </div>
                <Separator className="opacity-20 my-2" />
                <div className="flex justify-between">
                  <span className="text-base font-bold text-gray-900 dark:text-white">Total</span>
                  <span className="text-lg font-bold bg-gradient-to-r from-blue-600 to-blue-700 bg-clip-text text-transparent">
                    ₹{Number(generatedInvoice.total).toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              {/* UPI QR Code */}
              {upiVpa && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.2 }}
                  className="rounded-2xl p-6 bg-gradient-to-br from-blue-50 to-blue-100/50 dark:from-blue-500/[0.06] dark:to-blue-500/[0.02] border border-blue-200/30 dark:border-blue-500/10"
                >
                  <div className="flex items-center justify-center gap-2 mb-4">
                    <QrCode className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white">Pay with UPI</h3>
                  </div>
                  <motion.div
                    className="flex justify-center mb-4"
                    initial={{ scale: 0.8 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 200, delay: 0.3 }}
                  >
                    <div className="bg-white p-4 rounded-2xl shadow-[0_4px_20px_-4px_rgba(59,130,246,0.15)]">
                      <QRCodeSVG value={upiString} size={180} level="H" />
                    </div>
                  </motion.div>
                  <p className="text-[11px] text-center text-gray-500 dark:text-gray-400">
                    Scan with Google Pay, PhonePe, Paytm, or any UPI app
                  </p>
                  <p className="text-[10px] text-center text-gray-400 dark:text-gray-500 mt-1">
                    UPI: {upiVpa}
                  </p>
                </motion.div>
              )}

              {!upiVpa && (
                <div className="rounded-2xl p-4 bg-amber-50/60 dark:bg-amber-500/[0.06] border border-amber-200/30 dark:border-amber-500/10 text-center">
                  <p className="text-xs text-amber-700 dark:text-amber-400">
                    Set your UPI VPA in Settings to enable QR code payments
                  </p>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 print:hidden">
                <Button
                  onClick={handleDownload}
                  className="flex-1 h-11 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl font-medium shadow-[0_4px_16px_-2px_rgba(59,130,246,0.4)]"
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