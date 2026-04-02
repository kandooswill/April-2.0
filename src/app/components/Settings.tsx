import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { useAuth } from "@/app/context/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Button } from "./ui/button";
import { Separator } from "./ui/separator";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { toast } from "sonner";
import { Save, Building2, QrCode, FileText, Loader2, LayoutTemplate, Check, AlertCircle, X } from "lucide-react";
import { getMissingColumnsHelp, hasSchemaField, isMissingColumnError } from "@/lib/supabaseSchema";

const TEMPLATES = [
  { id: "classic", name: "Classic", desc: "Clean & minimal" },
  { id: "modern", name: "Modern", desc: "Bold gradient header" },
  { id: "compact", name: "Compact", desc: "Dense table layout" },
  { id: "formal", name: "Formal", desc: "SGST/CGST split, bordered" },
] as const;

export function Settings() {
  const { user, profile, refreshProfile } = useAuth();
  const [businessName, setBusinessName] = useState("");
  const [registeredAddress, setRegisteredAddress] = useState("");
  const [upiVpa, setUpiVpa] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  const [invoiceTc, setInvoiceTc] = useState("");
  const [invoiceTemplate, setInvoiceTemplate] = useState("classic");
  const [isSaving, setIsSaving] = useState(false);
  const [dismissedProfileSchemaError, setDismissedProfileSchemaError] = useState<string | null>(null);

  const missingProfileColumns = profile
    ? (["registered_address", "invoice_tc", "invoice_template"] as const).filter(
        (field) => !hasSchemaField(profile, field),
      )
    : [];
  const profileSchemaError = missingProfileColumns.length > 0
    ? getMissingColumnsHelp("Advanced invoice settings", "profiles", [...missingProfileColumns])
    : null;
  const visibleProfileSchemaError = profileSchemaError && dismissedProfileSchemaError !== profileSchemaError
    ? profileSchemaError
    : null;

  useEffect(() => {
    if (profile) {
      setBusinessName(profile.business_name || "");
      setRegisteredAddress(profile.registered_address || "");
      setUpiVpa(profile.upi_vpa || "");
      setGstNumber(profile.gst_number || "");
      setInvoiceTc(profile.invoice_tc || "");
      setInvoiceTemplate(profile.invoice_template || "classic");
    }
  }, [profile]);

  const handleSave = async () => {
    if (!user) return;
    setIsSaving(true);

    const basicProfileUpdate = {
      business_name: businessName,
      upi_vpa: upiVpa,
      gst_number: gstNumber,
      updated_at: new Date().toISOString(),
    };
    const fullProfileUpdate = profileSchemaError
      ? basicProfileUpdate
      : {
          ...basicProfileUpdate,
          registered_address: registeredAddress,
          invoice_tc: invoiceTc,
          invoice_template: invoiceTemplate,
        };

    try {
      const { error } = await supabase
        .from("profiles")
        .update(fullProfileUpdate)
        .eq("id", user.id);

      if (error) {
        if (
          isMissingColumnError(error, "profiles", "registered_address") ||
          isMissingColumnError(error, "profiles", "invoice_tc") ||
          isMissingColumnError(error, "profiles", "invoice_template")
        ) {
          const fallback = await supabase
            .from("profiles")
            .update(basicProfileUpdate)
            .eq("id", user.id);

          if (fallback.error) {
            throw fallback.error;
          }

          await refreshProfile();
          toast.success("Basic settings saved. Run the latest schema sync to unlock advanced invoice settings.");
          return;
        }

        throw error;
      }

      await refreshProfile();
      toast.success(
        profileSchemaError
          ? "Basic settings saved. Run the latest schema sync to unlock advanced invoice settings."
          : "Settings saved successfully",
      );
    } catch (err: any) {
      if (
        isMissingColumnError(err, "profiles", "registered_address") ||
        isMissingColumnError(err, "profiles", "invoice_tc") ||
        isMissingColumnError(err, "profiles", "invoice_template")
      ) {
        toast.error(
          getMissingColumnsHelp("Advanced invoice settings", "profiles", [
            "registered_address",
            "invoice_tc",
            "invoice_template",
          ]),
        );
      } else {
        toast.error(err.message || "Failed to save settings");
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-2xl">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 120, damping: 20 }}
      >
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">Settings</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Configure your business profile and payment details</p>
        </div>

        {visibleProfileSchemaError && (
          <Alert className="mb-6 rounded-2xl border-amber-200/70 bg-amber-50 text-amber-950 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-100">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle className="flex items-center justify-between gap-3">
              <span>Schema sync needed for advanced invoice settings</span>
              <button
                type="button"
                onClick={() => setDismissedProfileSchemaError(visibleProfileSchemaError)}
                className="rounded-md p-1 opacity-80 transition hover:opacity-100 hover:bg-amber-500/10"
                aria-label="Dismiss error"
              >
                <X className="h-4 w-4" />
              </button>
            </AlertTitle>
            <AlertDescription>
              <p>{visibleProfileSchemaError}</p>
              <p>Business name, UPI, and GST can still be saved right now.</p>
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-6">
          {/* Business Profile */}
          <Card className="glass-card air-shadow border-0 rounded-2xl overflow-hidden">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <Building2 className="w-4 h-4 text-[#0047FF] dark:text-[#4D7FFF]" />
                Business Profile
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <Label htmlFor="businessName" className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Business Name
                </Label>
                <Input
                  id="businessName"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Your Business Name"
                  className="mt-1.5 h-11 rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06]"
                />
              </div>
              <div>
                <Label htmlFor="registeredAddress" className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Registered Address
                </Label>
                <textarea
                  id="registeredAddress"
                  value={registeredAddress}
                  onChange={(e) => setRegisteredAddress(e.target.value)}
                  disabled={!!profileSchemaError}
                  placeholder="Full business address"
                  rows={3}
                  className="mt-1.5 w-full rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border border-gray-200/60 dark:border-white/[0.06] p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0047FF]/20 focus:border-[#0047FF]/50 transition-all resize-none disabled:cursor-not-allowed disabled:opacity-60"
                />
              </div>
              <div>
                <Label htmlFor="email" className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Email
                </Label>
                <Input
                  id="email"
                  value={user?.email || ""}
                  disabled
                  className="mt-1.5 h-11 rounded-xl bg-gray-100/80 dark:bg-white/[0.02] border-gray-200/60 dark:border-white/[0.04] opacity-60"
                />
              </div>
            </CardContent>
          </Card>

          {/* UPI Settings */}
          <Card className="glass-card air-shadow border-0 rounded-2xl overflow-hidden">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <QrCode className="w-4 h-4 text-[#0047FF] dark:text-[#4D7FFF]" />
                UPI Payment
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <Label htmlFor="upiVpa" className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  UPI VPA (Virtual Payment Address)
                </Label>
                <Input
                  id="upiVpa"
                  value={upiVpa}
                  onChange={(e) => setUpiVpa(e.target.value)}
                  placeholder="yourname@upi"
                  className="mt-1.5 h-11 rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06]"
                />
                <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-2">
                  This will be used in invoice QR codes. e.g., yourname@okicici, yourname@paytm
                </p>
              </div>
            </CardContent>
          </Card>

          {/* GST Details */}
          <Card className="glass-card air-shadow border-0 rounded-2xl overflow-hidden">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="w-4 h-4 text-[#0047FF] dark:text-[#4D7FFF]" />
                Tax Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div>
                <Label htmlFor="gstNumber" className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  GST Number
                </Label>
                <Input
                  id="gstNumber"
                  value={gstNumber}
                  onChange={(e) => setGstNumber(e.target.value)}
                  placeholder="e.g., 22AAAAA0000A1Z5"
                  className="mt-1.5 h-11 rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border-gray-200/60 dark:border-white/[0.06]"
                />
              </div>
            </CardContent>
          </Card>

          {/* Invoice Template Picker */}
          <Card className="glass-card air-shadow border-0 rounded-2xl overflow-hidden">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <LayoutTemplate className="w-4 h-4 text-[#0047FF] dark:text-[#4D7FFF]" />
                Invoice Template
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                {TEMPLATES.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setInvoiceTemplate(t.id)}
                    disabled={!!profileSchemaError}
                    className={`relative p-4 rounded-xl border-2 text-left transition-all duration-200 ${
                      invoiceTemplate === t.id
                        ? "border-[#0047FF] dark:border-[#4D7FFF] bg-[#0047FF]/[0.04] dark:bg-[#4D7FFF]/[0.06]"
                        : "border-gray-200/60 dark:border-white/[0.06] hover:border-gray-300 dark:hover:border-white/[0.12]"
                    } ${profileSchemaError ? "cursor-not-allowed opacity-60" : ""}`}
                  >
                    {invoiceTemplate === t.id && (
                      <div className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-[#0047FF] dark:bg-[#4D7FFF] flex items-center justify-center">
                        <Check className="w-3 h-3 text-white" />
                      </div>
                    )}
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{t.name}</p>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">{t.desc}</p>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Invoice Terms & Conditions */}
          <Card className="glass-card air-shadow border-0 rounded-2xl overflow-hidden">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="w-4 h-4 text-[#0047FF] dark:text-[#4D7FFF]" />
                Invoice Terms & Conditions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div>
                <Label htmlFor="invoiceTc" className="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Default T&C (appears on all invoices)
                </Label>
                <textarea
                  id="invoiceTc"
                  value={invoiceTc}
                  onChange={(e) => setInvoiceTc(e.target.value)}
                  disabled={!!profileSchemaError}
                  placeholder="Goods once sold will not be taken back or exchanged.&#10;All disputes subject to local jurisdiction only."
                  rows={4}
                  className="mt-1.5 w-full rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border border-gray-200/60 dark:border-white/[0.06] p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0047FF]/20 focus:border-[#0047FF]/50 transition-all resize-none disabled:cursor-not-allowed disabled:opacity-60"
                />
                <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-2">
                  These terms will appear at the bottom of every generated invoice.
                </p>
              </div>
            </CardContent>
          </Card>

          <Separator className="opacity-30" />

          {/* Save Button */}
          <motion.div whileTap={{ scale: 0.98 }}>
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="w-full h-12 bg-gradient-to-r from-[#0047FF] to-[#002299] hover:from-[#003BD9] hover:to-[#001A80] text-white rounded-xl font-medium shadow-[0_4px_20px_-4px_rgba(0,71,255,0.5)] transition-all duration-300"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              Save Changes
            </Button>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
