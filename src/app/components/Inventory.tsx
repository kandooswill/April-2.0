import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Search, Plus, Package, Pencil, Trash2, Loader2, History, ArrowLeft, ArrowDownRight, FileText, CalendarDays, ChevronDown, X } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card, CardContent } from "./ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { useAuth } from "@/app/context/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import { LOW_STOCK_THRESHOLD, formatCurrency, formatDate } from "@/lib/constants";
import { normalizeInvoiceRecord, getStockStatus, getStockStatusLabel } from "@/lib/utils";
import { toast } from "sonner";

interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
  category: string;
  user_id: string;
}

interface OrderRecord {
  id: string;
  item_name: string;
  quantity: number;
  rate: number;
  amount: number;
  invoice_number: string;
  transaction_id: string;
  client_name: string;
  date: string;
}

export function Inventory() {
  const { user } = useAuth();
  const [view, setView] = useState<"stock" | "orders">("stock");
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<InventoryItem | null>(null);
  const [deleteItem, setDeleteItem] = useState<InventoryItem | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Order history
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderSearch, setOrderSearch] = useState("");

  // Date filters for order history
  const [dateFilter, setDateFilter] = useState<"all" | "month" | "custom">("all");
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [showDateFilters, setShowDateFilters] = useState(false);

  const [form, setForm] = useState({
    name: "", sku: "", price: "", stock: "", category: "",
  });

  useEffect(() => {
    if (user) {
      fetchInventory();
      fetchOrders();
    }
  }, [user]);

  const fetchInventory = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("inventory")
      .select("*")
      .eq("user_id", user!.id)
      .order("created_at", { ascending: false });

    if (error) {
      toast.error("Failed to load inventory");
    } else {
      setInventory(data || []);
    }
    setLoading(false);
  };

  const fetchOrders = async () => {
    setLoadingOrders(true);
    try {
      // Get all invoices for this user
      const { data: invoices } = await supabase
        .from("invoices")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });

      if (!invoices || invoices.length === 0) {
        setOrders([]);
        setLoadingOrders(false);
        return;
      }

      // Get all invoice items
      const normalizedInvoices = invoices.map(normalizeInvoiceRecord);
      const { data: items } = await supabase
        .from("invoice_items")
        .select("*")
        .in("invoice_id", normalizedInvoices.map((i) => i.id));

      if (items) {
        const records: OrderRecord[] = items.map((item: any) => {
          const inv = normalizedInvoices.find((i) => i.id === item.invoice_id);
          return {
            id: item.id,
            item_name: item.name,
            quantity: item.quantity,
            rate: Number(item.rate),
            amount: Number(item.amount),
            invoice_number: inv?.invoice_number || "",
            transaction_id: inv?.transaction_id || "",
            client_name: inv?.client_name || "",
            date: inv?.created_at || "",
          };
        });
        // Sort by date descending
        records.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        setOrders(records);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to load order history";
      toast.error(message);
    }
    setLoadingOrders(false);
  };

  const handleSave = async () => {
    if (!form.name || !form.sku || !form.price || !form.stock) {
      toast.error("Please fill all required fields");
      return;
    }
    setIsSaving(true);

    try {
      if (editItem) {
        const { error } = await supabase
          .from("inventory")
          .update({
            name: form.name,
            sku: form.sku,
            price: parseFloat(form.price),
            stock: parseInt(form.stock),
            category: form.category || "General",
            updated_at: new Date().toISOString(),
          })
          .eq("id", editItem.id);

        if (error) throw error;
        toast.success("Item updated");
      } else {
        const { error } = await supabase.from("inventory").insert({
          user_id: user!.id,
          name: form.name,
          sku: form.sku,
          price: parseFloat(form.price),
          stock: parseInt(form.stock),
          category: form.category || "General",
        });

        if (error) throw error;
        toast.success("Item added");
      }

      resetForm();
      await fetchInventory();
    } catch (err: any) {
      toast.error(err.message || "Failed to save item");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteItem) return;
    try {
      const { error } = await supabase
        .from("inventory")
        .delete()
        .eq("id", deleteItem.id);

      if (error) throw error;
      toast.success("Item deleted");
      setDeleteItem(null);
      await fetchInventory();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete item");
    }
  };

  const resetForm = () => {
    setForm({ name: "", sku: "", price: "", stock: "", category: "" });
    setIsAddDialogOpen(false);
    setEditItem(null);
  };

  const openEdit = (item: InventoryItem) => {
    setForm({
      name: item.name,
      sku: item.sku,
      price: item.price.toString(),
      stock: item.stock.toString(),
      category: item.category,
    });
    setEditItem(item);
    setIsAddDialogOpen(true);
  };

  const filteredInventory = inventory.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.sku.toLowerCase().includes(searchQuery.toLowerCase());
    const status = getStockStatus(item.stock);
    const matchesFilter =
      filterStatus === "all" ||
      (filterStatus === "in-stock" && status === "ok") ||
      (filterStatus === "low-stock" && status === "low") ||
      (filterStatus === "out-of-stock" && status === "out");
    return matchesSearch && matchesFilter;
  });

  // Generate last 6 months for quick-select
  const monthOptions = Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    return {
      value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: d.toLocaleDateString("en-IN", { month: "short", year: "numeric" }),
    };
  });

  const filteredOrders = orders.filter((o) => {
    // Text search
    const matchesSearch =
      o.item_name.toLowerCase().includes(orderSearch.toLowerCase()) ||
      o.client_name.toLowerCase().includes(orderSearch.toLowerCase()) ||
      o.invoice_number.toLowerCase().includes(orderSearch.toLowerCase()) ||
      (o.transaction_id && o.transaction_id.toLowerCase().includes(orderSearch.toLowerCase()));
    if (!matchesSearch) return false;

    // Date filter
    if (dateFilter === "month" && selectedMonth) {
      const [y, m] = selectedMonth.split("-").map(Number);
      const orderDate = new Date(o.date);
      if (orderDate.getFullYear() !== y || orderDate.getMonth() + 1 !== m) return false;
    } else if (dateFilter === "custom") {
      const orderDate = new Date(o.date);
      if (customStart && orderDate < new Date(customStart)) return false;
      if (customEnd) {
        const end = new Date(customEnd);
        end.setHours(23, 59, 59, 999);
        if (orderDate > end) return false;
      }
    }
    return true;
  });

  if (loading) {
    return (
      <div className="p-6 md:p-8 space-y-6">
        <div className="h-8 w-56 bg-gray-200/60 dark:bg-white/[0.04] rounded-xl animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-[180px] bg-gray-200/40 dark:bg-white/[0.03] rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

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
              {view === "stock" ? "Inventory" : "Order History"}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {view === "stock" ? "Manage your product stock" : "Track stock movements from invoices"}
            </p>
          </div>
          <Button
            variant="ghost"
            onClick={() => setView(view === "stock" ? "orders" : "stock")}
            className="rounded-xl text-sm h-10 bg-gray-100/80 dark:bg-white/[0.04] hover:bg-gray-200/80 dark:hover:bg-white/[0.08]"
          >
            {view === "stock" ? (
              <><History className="w-4 h-4 mr-2" /> Order History</>
            ) : (
              <><ArrowLeft className="w-4 h-4 mr-2" /> Stock</>
            )}
          </Button>
        </div>

        {view === "orders" ? (
          /* ─── ORDER HISTORY ─────────────────────── */
          <>
            {/* Search + Date Filter Toggle */}
            <div className="flex flex-col md:flex-row gap-3 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search by item, client, invoice, or transaction ID..."
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  className="pl-10 h-11 rounded-xl bg-white/70 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06] backdrop-blur-sm"
                />
              </div>
              <Button
                variant="ghost"
                onClick={() => setShowDateFilters(!showDateFilters)}
                className={`rounded-xl text-sm h-11 px-4 flex-shrink-0 ${
                  dateFilter !== "all"
                    ? "bg-[#0047FF]/[0.08] dark:bg-[#4D7FFF]/[0.1] text-[#0047FF] dark:text-[#4D7FFF] border border-[#0047FF]/20 dark:border-[#4D7FFF]/20"
                    : "bg-gray-100/80 dark:bg-white/[0.04] hover:bg-gray-200/80 dark:hover:bg-white/[0.08]"
                }`}
              >
                <CalendarDays className="w-4 h-4 mr-2" />
                {dateFilter === "all" ? "Filter by Date" : dateFilter === "month" ? monthOptions.find(m => m.value === selectedMonth)?.label || "Month" : "Custom Range"}
                <ChevronDown className={`w-3.5 h-3.5 ml-1.5 transition-transform ${showDateFilters ? "rotate-180" : ""}`} />
              </Button>
            </div>

            {/* Date Filter Panel */}
            <AnimatePresence>
              {showDateFilters && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden mb-4"
                >
                  <Card className="glass-card air-shadow border-0 rounded-2xl">
                    <CardContent className="p-4 space-y-4">
                      {/* Filter type selector */}
                      <div className="flex bg-gray-100/80 dark:bg-white/[0.04] rounded-xl p-0.5 w-fit">
                        {(["all", "month", "custom"] as const).map((f) => (
                          <button
                            key={f}
                            onClick={() => setDateFilter(f)}
                            className={`px-4 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                              dateFilter === f
                                ? "bg-white dark:bg-white/[0.1] text-gray-900 dark:text-white shadow-sm"
                                : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                            }`}
                          >
                            {f === "all" ? "All Time" : f === "month" ? "Monthly" : "Date Range"}
                          </button>
                        ))}
                      </div>

                      {/* Monthly quick-select */}
                      {dateFilter === "month" && (
                        <motion.div
                          initial={{ opacity: 0, y: -5 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="flex flex-wrap gap-2"
                        >
                          {monthOptions.map((m) => (
                            <button
                              key={m.value}
                              onClick={() => setSelectedMonth(m.value)}
                              className={`px-3.5 py-2 text-xs font-medium rounded-xl transition-all duration-200 ${
                                selectedMonth === m.value
                                  ? "bg-[#0047FF] dark:bg-[#4D7FFF] text-white shadow-[0_2px_8px_-2px_rgba(0,71,255,0.4)]"
                                  : "bg-gray-50/80 dark:bg-white/[0.03] text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/[0.06] border border-gray-200/40 dark:border-white/[0.06]"
                              }`}
                            >
                              {m.label}
                            </button>
                          ))}
                        </motion.div>
                      )}

                      {/* Custom date range */}
                      {dateFilter === "custom" && (
                        <motion.div
                          initial={{ opacity: 0, y: -5 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="flex flex-wrap items-end gap-3"
                        >
                          <div>
                            <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 block mb-1.5">From</label>
                            <Input
                              type="date"
                              value={customStart}
                              onChange={(e) => setCustomStart(e.target.value)}
                              className="h-10 rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06] text-sm w-40"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500 block mb-1.5">To</label>
                            <Input
                              type="date"
                              value={customEnd}
                              onChange={(e) => setCustomEnd(e.target.value)}
                              className="h-10 rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06] text-sm w-40"
                            />
                          </div>
                          {(customStart || customEnd) && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => { setCustomStart(""); setCustomEnd(""); }}
                              className="h-10 rounded-xl text-xs text-gray-500 hover:text-red-500"
                            >
                              <X className="w-3.5 h-3.5 mr-1" /> Clear
                            </Button>
                          )}
                        </motion.div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>

            {loadingOrders ? (
              [...Array(4)].map((_, i) => (
                <div key={i} className="h-20 mb-3 bg-gray-200/40 dark:bg-white/[0.03] rounded-2xl animate-pulse" />
              ))
            ) : filteredOrders.length === 0 ? (
              <div className="text-center py-16">
                <FileText className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {orders.length === 0 ? "No orders yet. Generate invoices to see stock movements." : "No orders match your search."}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Summary stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                  <Card className="glass-card air-shadow border-0 rounded-2xl">
                    <CardContent className="p-4 text-center">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">Orders</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                        {new Set(filteredOrders.map(o => o.invoice_number)).size}
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="glass-card air-shadow border-0 rounded-2xl">
                    <CardContent className="p-4 text-center">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">Units Sold</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                        {filteredOrders.reduce((sum, o) => sum + o.quantity, 0)}
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="glass-card air-shadow border-0 rounded-2xl">
                    <CardContent className="p-4 text-center">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">Revenue</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                        {formatCurrency(filteredOrders.reduce((sum, o) => sum + o.amount, 0))}
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="glass-card air-shadow border-0 rounded-2xl">
                    <CardContent className="p-4 text-center">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-gray-500">Items</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                        {new Set(filteredOrders.map(o => o.item_name)).size}
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {/* Order list */}
                {filteredOrders.map((order, i) => (
                  <motion.div
                    key={order.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i * 0.02, 0.3) }}
                  >
                    <Card className="glass-card air-shadow border-0 rounded-2xl hover:translate-y-[-1px] transition-transform">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-xl bg-red-500/10 dark:bg-red-400/10 flex items-center justify-center">
                              <ArrowDownRight className="w-5 h-5 text-red-600 dark:text-red-400" />
                            </div>
                            <div>
                              <h4 className="text-sm font-bold text-gray-900 dark:text-white">{order.item_name}</h4>
                              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                <span className="text-[11px] text-gray-500 dark:text-gray-400">
                                  {order.client_name}
                                </span>
                                <span className="text-[10px] text-gray-300 dark:text-gray-600">•</span>
                                <span className="text-[11px] text-gray-400 dark:text-gray-500">
                                  {new Date(order.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                                </span>
                                <span className="text-[10px] text-gray-300 dark:text-gray-600">•</span>
                                <span className="text-[10px] font-mono text-gray-400 dark:text-gray-500">
                                  {order.invoice_number}
                                </span>
                                {order.transaction_id && (
                                  <>
                                    <span className="text-[10px] text-gray-300 dark:text-gray-600">•</span>
                                    <span className="text-[10px] font-mono px-1.5 py-0.5 bg-gray-100 dark:bg-white/[0.04] rounded text-gray-400 dark:text-gray-500">
                                      {order.transaction_id}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold text-gray-900 dark:text-white">
                              −{order.quantity} units
                            </p>
                            <p className="text-[11px] text-gray-500 dark:text-gray-400">
                              {formatCurrency(order.amount)}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </>
        ) : (
          /* ─── STOCK VIEW ─────────────────────── */
          <>
            {/* Search & Filter */}
            <div className="flex flex-col md:flex-row gap-3 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search products or SKU..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 h-11 rounded-xl bg-white/70 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06] backdrop-blur-sm"
                />
              </div>
              <div className="flex gap-3">
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-[160px] h-11 rounded-xl bg-white/70 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06]">
                    <SelectValue placeholder="Filter" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Items</SelectItem>
                    <SelectItem value="in-stock">In Stock</SelectItem>
                    <SelectItem value="low-stock">Low Stock</SelectItem>
                    <SelectItem value="out-of-stock">Out of Stock</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Inventory Grid */}
            {filteredInventory.length === 0 && !loading ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center justify-center py-20"
              >
                <motion.div
                  className="w-16 h-16 rounded-full bg-gray-100 dark:bg-white/[0.04] flex items-center justify-center mb-4"
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                >
                  <Package className="w-8 h-8 text-gray-400 dark:text-gray-500" />
                </motion.div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {inventory.length === 0 ? "No products yet. Add your first item!" : "No items match your search."}
                </p>
              </motion.div>
            ) : (
              <motion.div
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
                initial="hidden"
                animate="show"
                variants={{
                  hidden: {},
                  show: { transition: { staggerChildren: 0.05 } },
                }}
              >
                {filteredInventory.map((item) => {
                  const status = getStockStatus(item.stock);
                  return (
                    <motion.div
                      key={item.id}
                      variants={{
                        hidden: { opacity: 0, y: 20, scale: 0.96 },
                        show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 150, damping: 18 } },
                      }}
                      layout
                    >
                      <Card className="glass-card air-shadow border-0 rounded-2xl overflow-hidden group hover:translate-y-[-2px] transition-transform duration-300">
                        <CardContent className="p-5">
                          <div className="flex items-start justify-between mb-4">
                            <div className="w-10 h-10 rounded-xl bg-[#0047FF]/10 dark:bg-[#4D7FFF]/10 flex items-center justify-center">
                              <Package className="w-5 h-5 text-[#0047FF] dark:text-[#4D7FFF]" />
                            </div>
                            <div className="flex items-center gap-2">
                              <div
                                className={
                                  status === "ok" ? "glow-green" : status === "low" ? "glow-amber" : "glow-red"
                                }
                              />
                              <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                                {getStockStatusLabel(item.stock)}
                              </span>
                            </div>
                          </div>

                          <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-1 truncate">{item.name}</h3>
                          <p className="text-[11px] text-gray-400 dark:text-gray-500 mb-4">SKU: {item.sku}</p>

                          <div className="grid grid-cols-3 gap-3 text-center">
                            <div className="px-2 py-2 rounded-lg bg-gray-50/80 dark:bg-white/[0.02]">
                              <p className="text-[10px] text-gray-400 dark:text-gray-500 uppercase">Price</p>
                              <p className="text-xs font-bold text-gray-900 dark:text-white mt-0.5">{formatCurrency(item.price)}</p>
                            </div>
                            <div className="px-2 py-2 rounded-lg bg-gray-50/80 dark:bg-white/[0.02]">
                              <p className="text-[10px] text-gray-400 dark:text-gray-500 uppercase">Stock</p>
                              <p className="text-xs font-bold text-gray-900 dark:text-white mt-0.5">{item.stock}</p>
                            </div>
                            <div className="px-2 py-2 rounded-lg bg-gray-50/80 dark:bg-white/[0.02]">
                              <p className="text-[10px] text-gray-400 dark:text-gray-500 uppercase">Type</p>
                              <p className="text-xs font-bold text-gray-900 dark:text-white mt-0.5 truncate">{item.category}</p>
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex gap-2 mt-4 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEdit(item)}
                              className="flex-1 h-8 text-xs rounded-lg bg-gray-100/80 dark:bg-white/[0.04] hover:bg-gray-200/80 dark:hover:bg-white/[0.08]"
                            >
                              <Pencil className="w-3 h-3 mr-1.5" />
                              Edit
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeleteItem(item)}
                              className="h-8 text-xs rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"
                              aria-label={`Delete ${item.name}`}
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </motion.div>
            )}
          </>
        )}
      </motion.div>

      {/* FAB - Floating Add Button (only on stock view) */}
      {view === "stock" && (
        <motion.button
          onClick={() => { resetForm(); setIsAddDialogOpen(true); }}
          className="fixed bottom-8 right-8 w-14 h-14 rounded-2xl bg-gradient-to-br from-[#0047FF] to-[#002299] text-white shadow-[0_8px_32px_-4px_rgba(0,71,255,0.5)] flex items-center justify-center z-30"
          whileHover={{ scale: 1.08, y: -2 }}
          whileTap={{ scale: 0.95 }}
          animate={{ y: [0, -4, 0] }}
          transition={{ y: { duration: 3, repeat: Infinity, ease: "easeInOut" } }}
        >
          <Plus className="w-6 h-6" />
        </motion.button>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={(open) => { if (!open) resetForm(); }}>
        <DialogContent className="sm:max-w-md rounded-2xl border-0 glass-card air-shadow">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">
              {editItem ? "Edit Item" : "Add New Item"}
            </DialogTitle>
            <DialogDescription className="text-sm text-gray-500">
              {editItem ? "Update the product details." : "Enter the details of the new product."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div>
              <Label htmlFor="itemName" className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">Product Name</Label>
              <Input
                id="itemName"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Enter product name"
                className="mt-1.5 h-11 rounded-xl bg-white/70 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06] backdrop-blur-sm"
              />
            </div>
            <div>
              <Label htmlFor="itemSku" className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">SKU</Label>
              <Input
                id="itemSku"
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder="e.g., PD-001"
                className="mt-1.5 h-11 rounded-xl bg-white/70 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06] backdrop-blur-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="itemPrice" className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">Price (₹)</Label>
                <Input
                  id="itemPrice"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="0.00"
                  className="mt-1.5 h-11 rounded-xl bg-white/70 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06] backdrop-blur-sm"
                />
              </div>
              <div>
                <Label htmlFor="itemStock" className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">Stock</Label>
                <Input
                  id="itemStock"
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  placeholder="0"
                  className="mt-1.5 h-11 rounded-xl bg-white/70 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06] backdrop-blur-sm"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="itemCategory" className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">Category</Label>
              <Input
                id="itemCategory"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="e.g., Electronics"
                className="mt-1.5 h-11 rounded-xl bg-white/70 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06] backdrop-blur-sm"
              />
            </div>
            <motion.div whileTap={{ scale: 0.98 }}>
              <Button
                onClick={handleSave}
                disabled={isSaving}
                className="w-full h-11 bg-gradient-to-r from-[#0047FF] to-[#002299] hover:from-[#003BD9] hover:to-[#001A80] text-white rounded-xl font-medium shadow-[0_4px_16px_-2px_rgba(0,71,255,0.4)] transition-all"
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                {editItem ? "Update Item" : "Add Item"}
              </Button>
            </motion.div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={!!deleteItem} onOpenChange={(open) => { if (!open) setDeleteItem(null); }}>
        <DialogContent className="sm:max-w-sm rounded-2xl border-0 glass-card air-shadow">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Delete Item</DialogTitle>
            <DialogDescription className="text-sm text-gray-500">
              Are you sure you want to delete "{deleteItem?.name}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-3 mt-4">
            <Button
              variant="ghost"
              onClick={() => setDeleteItem(null)}
              className="flex-1 h-11 rounded-xl"
            >
              Cancel
            </Button>
            <Button
              onClick={handleDelete}
              className="flex-1 h-11 bg-red-600 hover:bg-red-700 text-white rounded-xl"
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
