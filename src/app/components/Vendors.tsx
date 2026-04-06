import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Plus, Search, Pencil, Trash2, Loader2, Users, Phone, Mail, MapPin, AlertCircle, X } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card, CardContent } from "./ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { useAuth } from "@/app/context/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import { getMissingRelationHelp, isMissingRelationError } from "@/lib/supabaseSchema";
import { toast } from "sonner";

interface Vendor {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  gst_number: string;
  created_at: string;
}

export function Vendors() {
  const { user } = useAuth();
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editVendor, setEditVendor] = useState<Vendor | null>(null);
  const [deleteVendor, setDeleteVendor] = useState<Vendor | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [schemaError, setSchemaError] = useState<string | null>(null);
  const [dismissedSchemaError, setDismissedSchemaError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "", phone: "", email: "", address: "", gst_number: "",
  });

  useEffect(() => {
    if (user) fetchVendors();
  }, [user]);

  const visibleSchemaError = schemaError && dismissedSchemaError !== schemaError
    ? schemaError
    : null;

  const fetchVendors = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("vendors")
      .select("*")
      .eq("user_id", user!.id)
      .order("name");

    if (error) {
      if (isMissingRelationError(error, "vendors")) {
        setSchemaError(getMissingRelationHelp("Vendor management", "vendors"));
        setVendors([]);
      } else {
        setSchemaError(null);
        toast.error("Failed to load vendors");
      }
    } else {
      setSchemaError(null);
      setVendors(data || []);
    }
    setLoading(false);
  };

  const openAdd = () => {
    if (schemaError) {
      toast.error(schemaError);
      return;
    }
    setEditVendor(null);
    setForm({ name: "", phone: "", email: "", address: "", gst_number: "" });
    setIsDialogOpen(true);
  };

  const openEdit = (v: Vendor) => {
    if (schemaError) {
      toast.error(schemaError);
      return;
    }
    setEditVendor(v);
    setForm({
      name: v.name,
      phone: v.phone || "",
      email: v.email || "",
      address: v.address || "",
      gst_number: v.gst_number || "",
    });
    setIsDialogOpen(true);
  };

  const handleSave = async () => {
    if (schemaError) {
      toast.error(schemaError);
      return;
    }
    if (!form.name.trim()) {
      toast.error("Vendor name is required");
      return;
    }
    setIsSaving(true);
    try {
      if (editVendor) {
        const { error } = await supabase
          .from("vendors")
          .update({
            name: form.name.trim(),
            phone: form.phone.trim(),
            email: form.email.trim(),
            address: form.address.trim(),
            gst_number: form.gst_number.trim(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", editVendor.id);
        if (error) throw error;
        toast.success("Vendor updated");
      } else {
        const { error } = await supabase
          .from("vendors")
          .insert({
            user_id: user!.id,
            name: form.name.trim(),
            phone: form.phone.trim(),
            email: form.email.trim(),
            address: form.address.trim(),
            gst_number: form.gst_number.trim(),
          });
        if (error) throw error;
        toast.success("Vendor added");
      }
      setIsDialogOpen(false);
      fetchVendors();
    } catch (err: any) {
      if (isMissingRelationError(err, "vendors")) {
        const message = getMissingRelationHelp("Vendor management", "vendors");
        setSchemaError(message);
        toast.error(message);
      } else {
        toast.error(err.message || "Failed to save vendor");
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteVendor) return;
    if (schemaError) {
      toast.error(schemaError);
      return;
    }
    try {
      const { error } = await supabase
        .from("vendors")
        .delete()
        .eq("id", deleteVendor.id);
      if (error) throw error;
      toast.success("Vendor deleted");
      setDeleteVendor(null);
      fetchVendors();
    } catch (err: any) {
      if (isMissingRelationError(err, "vendors")) {
        const message = getMissingRelationHelp("Vendor management", "vendors");
        setSchemaError(message);
        toast.error(message);
      } else {
        toast.error(err.message || "Failed to delete vendor");
      }
    }
  };

  const filtered = vendors.filter((v) =>
    v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    v.phone.includes(searchQuery) ||
    v.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="p-6 md:p-8 space-y-4">
        <div className="h-8 w-40 bg-gray-200/60 dark:bg-white/[0.04] rounded-xl animate-pulse" />
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-20 bg-gray-200/40 dark:bg-white/[0.03] rounded-2xl animate-pulse" />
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
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">Vendors</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Manage your saved clients & vendors</p>
          </div>
          <Button
            onClick={openAdd}
            disabled={!!schemaError}
            className="h-11 rounded-xl bg-gradient-to-r from-[#0047FF] to-[#002299] hover:from-[#003BD9] hover:to-[#001A80] text-white font-medium shadow-[0_4px_16px_-2px_rgba(0,71,255,0.4)]"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Vendor
          </Button>
        </div>

        {visibleSchemaError && (
          <Alert className="mb-6 rounded-2xl border-red-200/70 bg-red-50 text-red-900 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-100">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle className="flex items-center justify-between gap-3">
              <span>Supabase migration required</span>
              <button
                type="button"
                onClick={() => setDismissedSchemaError(visibleSchemaError)}
                className="rounded-md p-1 opacity-80 transition hover:opacity-100 hover:bg-red-500/10"
                aria-label="Dismiss error"
              >
                <X className="h-4 w-4" />
              </button>
            </AlertTitle>
            <AlertDescription>
              <p>{visibleSchemaError}</p>
            </AlertDescription>
          </Alert>
        )}

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search vendors..."
            disabled={!!schemaError}
            className="pl-10 h-11 rounded-xl bg-white/70 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06] backdrop-blur-sm"
          />
        </div>

        {/* Vendor List */}
        {filtered.length === 0 ? (
          <div className="text-center py-16">
            <Users className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {vendors.length === 0 ? "No vendors yet. Add your first vendor!" : "No matching vendors found."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {filtered.map((v, i) => (
                <motion.div
                  key={v.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ delay: i * 0.03 }}
                >
                  <Card className="glass-card air-shadow border-0 rounded-2xl hover:translate-y-[-1px] transition-transform">
                    <CardContent className="p-4 flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-[#0047FF]/10 dark:bg-[#4D7FFF]/10 flex items-center justify-center flex-shrink-0">
                        <Users className="w-5 h-5 text-[#0047FF] dark:text-[#4D7FFF]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-bold text-gray-900 dark:text-white truncate">{v.name}</h4>
                        <div className="flex flex-wrap gap-x-4 gap-y-0.5 mt-0.5">
                          {v.phone && (
                            <span className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-1">
                              <Phone className="w-3 h-3" /> {v.phone}
                            </span>
                          )}
                          {v.email && (
                            <span className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-1">
                              <Mail className="w-3 h-3" /> {v.email}
                            </span>
                          )}
                          {v.address && (
                            <span className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-1">
                              <MapPin className="w-3 h-3" /> {v.address.substring(0, 40)}{v.address.length > 40 ? "…" : ""}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-1 flex-shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(v)}
                          className="w-8 h-8 rounded-lg text-gray-400 hover:text-[#0047FF] hover:bg-[#0047FF]/[0.06]"
                          aria-label={`Edit ${v.name}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteVendor(v)}
                          className="w-8 h-8 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                          aria-label={`Delete ${v.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </motion.div>

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl border-0 glass-card air-shadow">
          <DialogHeader>
            <DialogTitle>{editVendor ? "Edit Vendor" : "Add Vendor"}</DialogTitle>
            <DialogDescription>
              {editVendor ? "Update vendor details" : "Add a new vendor to your list"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div>
              <Label htmlFor="vendorName" className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">Name *</Label>
              <Input
                id="vendorName"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Vendor / Client name"
                className="mt-1.5 h-11 rounded-xl bg-white/70 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06] backdrop-blur-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="vendorPhone" className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">Phone</Label>
                <Input
                  id="vendorPhone"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="Phone number"
                  className="mt-1.5 h-11 rounded-xl bg-white/70 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06] backdrop-blur-sm"
                />
              </div>
              <div>
                <Label htmlFor="vendorEmail" className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">Email</Label>
                <Input
                  id="vendorEmail"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Email address"
                  className="mt-1.5 h-11 rounded-xl bg-white/70 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06] backdrop-blur-sm"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="vendorAddress" className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">Address</Label>
              <textarea
                id="vendorAddress"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Full address"
                rows={2}
                className="mt-1.5 w-full rounded-xl bg-white/70 dark:bg-white/[0.03] border border-gray-200/60 dark:border-white/[0.06] p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0047FF]/20 focus:border-[#0047FF]/50 transition-all resize-none backdrop-blur-sm"
              />
            </div>
            <div>
              <Label htmlFor="vendorGst" className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">GST Number</Label>
              <Input
                id="vendorGst"
                value={form.gst_number}
                onChange={(e) => setForm({ ...form, gst_number: e.target.value })}
                placeholder="e.g., 22AAAAA0000A1Z5"
                className="mt-1.5 h-11 rounded-xl bg-white/70 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06] backdrop-blur-sm"
              />
            </div>
            <Button
              onClick={handleSave}
              disabled={isSaving || !!schemaError}
              className="w-full h-11 bg-gradient-to-r from-[#0047FF] to-[#002299] hover:from-[#003BD9] hover:to-[#001A80] text-white rounded-xl font-medium shadow-[0_4px_16px_-2px_rgba(0,71,255,0.4)] transition-all"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              {editVendor ? "Update Vendor" : "Add Vendor"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={!!deleteVendor} onOpenChange={() => setDeleteVendor(null)}>
        <DialogContent className="sm:max-w-sm rounded-2xl border-0 glass-card air-shadow">
          <DialogHeader>
            <DialogTitle>Delete Vendor</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <strong>{deleteVendor?.name}</strong>? This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-3 mt-4">
            <Button
              variant="ghost"
              onClick={() => setDeleteVendor(null)}
              className="flex-1 h-10 rounded-xl"
            >
              Cancel
            </Button>
            <Button
              onClick={handleDelete}
              className="flex-1 h-10 rounded-xl bg-red-500 hover:bg-red-600 text-white"
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
