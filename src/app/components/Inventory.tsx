import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Search, Plus, Package, Pencil, Trash2, Loader2, X } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card, CardContent } from "./ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { useAuth } from "@/app/context/AuthContext";
import { supabase } from "@/lib/supabaseClient";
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

export function Inventory() {
  const { user } = useAuth();
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<InventoryItem | null>(null);
  const [deleteItem, setDeleteItem] = useState<InventoryItem | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [form, setForm] = useState({
    name: "", sku: "", price: "", stock: "", category: "",
  });

  useEffect(() => {
    if (user) fetchInventory();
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

  const handleSave = async () => {
    if (!form.name || !form.sku || !form.price || !form.stock) {
      toast.error("Please fill all required fields");
      return;
    }
    setIsSaving(true);

    try {
      if (editItem) {
        // Update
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
        // Insert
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

  const getStockStatus = (stock: number) => {
    if (stock === 0) return "out";
    if (stock < 10) return "low";
    return "ok";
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
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">Inventory</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Manage your product stock</p>
        </div>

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
                        <div className="w-10 h-10 rounded-xl bg-blue-500/10 dark:bg-blue-400/10 flex items-center justify-center">
                          <Package className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div className="flex items-center gap-2">
                          <div
                            className={
                              status === "ok" ? "glow-green" : status === "low" ? "glow-amber" : "glow-red"
                            }
                          />
                          <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                            {status === "ok" ? "In Stock" : status === "low" ? "Low Stock" : "Out of Stock"}
                          </span>
                        </div>
                      </div>

                      <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-1 truncate">{item.name}</h3>
                      <p className="text-[11px] text-gray-400 dark:text-gray-500 mb-4">SKU: {item.sku}</p>

                      <div className="grid grid-cols-3 gap-3 text-center">
                        <div className="px-2 py-2 rounded-lg bg-gray-50/80 dark:bg-white/[0.02]">
                          <p className="text-[10px] text-gray-400 dark:text-gray-500 uppercase">Price</p>
                          <p className="text-xs font-bold text-gray-900 dark:text-white mt-0.5">₹{item.price.toLocaleString("en-IN")}</p>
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
      </motion.div>

      {/* FAB - Floating Add Button */}
      <motion.button
        onClick={() => { resetForm(); setIsAddDialogOpen(true); }}
        className="fixed bottom-8 right-8 w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-[0_8px_32px_-4px_rgba(59,130,246,0.5)] flex items-center justify-center z-30"
        whileHover={{ scale: 1.08, y: -2 }}
        whileTap={{ scale: 0.95 }}
        animate={{ y: [0, -4, 0] }}
        transition={{ y: { duration: 3, repeat: Infinity, ease: "easeInOut" } }}
      >
        <Plus className="w-6 h-6" />
      </motion.button>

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
              <Label className="text-xs uppercase tracking-wider text-gray-500">Product Name</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Enter product name"
                className="mt-1.5 h-11 rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06]"
              />
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider text-gray-500">SKU</Label>
              <Input
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder="e.g., PD-001"
                className="mt-1.5 h-11 rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs uppercase tracking-wider text-gray-500">Price (₹)</Label>
                <Input
                  type="number"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="0.00"
                  className="mt-1.5 h-11 rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06]"
                />
              </div>
              <div>
                <Label className="text-xs uppercase tracking-wider text-gray-500">Stock</Label>
                <Input
                  type="number"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  placeholder="0"
                  className="mt-1.5 h-11 rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06]"
                />
              </div>
            </div>
            <div>
              <Label className="text-xs uppercase tracking-wider text-gray-500">Category</Label>
              <Input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="e.g., Electronics"
                className="mt-1.5 h-11 rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06]"
              />
            </div>
            <motion.div whileTap={{ scale: 0.98 }}>
              <Button
                onClick={handleSave}
                disabled={isSaving}
                className="w-full h-11 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl font-medium shadow-[0_4px_16px_-2px_rgba(59,130,246,0.4)] transition-all"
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