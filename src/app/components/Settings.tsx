import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { useAuth } from "@/app/context/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Button } from "./ui/button";
import { Separator } from "./ui/separator";
import { toast } from "sonner";
import { Save, Building2, QrCode, FileText, Loader2 } from "lucide-react";

export function Settings() {
  const { user, profile, refreshProfile } = useAuth();
  const [businessName, setBusinessName] = useState("");
  const [registeredAddress, setRegisteredAddress] = useState("");
  const [upiVpa, setUpiVpa] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setBusinessName(profile.business_name || "");
      setRegisteredAddress(profile.registered_address || "");
      setUpiVpa(profile.upi_vpa || "");
      setGstNumber(profile.gst_number || "");
    }
  }, [profile]);

  const handleSave = async () => {
    if (!user) return;
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          business_name: businessName,
          registered_address: registeredAddress,
          upi_vpa: upiVpa,
          gst_number: gstNumber,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);

      if (error) throw error;
      await refreshProfile();
      toast.success("Settings saved successfully");
    } catch (err: any) {
      toast.error(err.message || "Failed to save settings");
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

        <div className="space-y-6">
          {/* Business Profile */}
          <Card className="glass-card air-shadow border-0 rounded-2xl overflow-hidden">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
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
                  placeholder="Full business address"
                  rows={3}
                  className="mt-1.5 w-full rounded-xl bg-gray-50/80 dark:bg-white/[0.03] border border-gray-200/60 dark:border-white/[0.06] p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0047FF]/20 focus:border-[#0047FF]/50 transition-all resize-none"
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
                <QrCode className="w-4 h-4 text-blue-600 dark:text-blue-400" />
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
                <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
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

          <Separator className="opacity-30" />

          {/* Save Button */}
          <motion.div whileTap={{ scale: 0.98 }}>
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="w-full h-12 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl font-medium shadow-[0_4px_20px_-4px_rgba(59,130,246,0.5)] transition-all duration-300"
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
