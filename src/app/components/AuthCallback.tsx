import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { motion } from "motion/react";
import { supabase } from "@/lib/supabaseClient";
import { CheckCircle, Loader2, XCircle } from "lucide-react";

export function AuthCallback() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");

  useEffect(() => {
    const handleCallback = async () => {
      try {
        // Supabase will auto-detect the token in the URL hash
        // and establish the session via detectSessionInUrl: true
        const { data: { session }, error } = await supabase.auth.getSession();

        if (error) {
          console.error("Auth callback error:", error);
          setStatus("error");
          setTimeout(() => navigate("/login"), 3000);
          return;
        }

        if (session) {
          setStatus("success");
          setTimeout(() => navigate("/"), 1500);
        } else {
          // No session yet — wait for onAuthStateChange to pick it up
          const { data: { subscription } } = supabase.auth.onAuthStateChange(
            (_event, session) => {
              if (session) {
                setStatus("success");
                setTimeout(() => navigate("/"), 1500);
                subscription.unsubscribe();
              }
            }
          );

          // Timeout fallback
          setTimeout(() => {
            setStatus("success");
            navigate("/login");
            subscription.unsubscribe();
          }, 5000);
        }
      } catch {
        setStatus("error");
        setTimeout(() => navigate("/login"), 3000);
      }
    };

    handleCallback();
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FDFDFD] dark:bg-[#08080A]">
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 120, damping: 20 }}
        className="bg-white/80 dark:bg-white/[0.04] backdrop-blur-2xl rounded-3xl border border-white/50 dark:border-white/[0.06] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.08)] dark:shadow-[0_20px_60px_-15px_rgba(0,0,0,0.5)] p-10 text-center max-w-sm mx-4"
      >
        {status === "loading" && (
          <>
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              className="w-12 h-12 mx-auto mb-4"
            >
              <Loader2 className="w-12 h-12 text-[#0047FF] dark:text-[#4D7FFF]" />
            </motion.div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Verifying your email...</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Please wait a moment</p>
          </>
        )}
        {status === "success" && (
          <motion.div initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 200 }}>
            <CheckCircle className="w-14 h-14 text-[#00C853] dark:text-[#69F0AE] mx-auto mb-4" />
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Email Verified!</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Redirecting to your dashboard...</p>
          </motion.div>
        )}
        {status === "error" && (
          <motion.div initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 200 }}>
            <XCircle className="w-14 h-14 text-red-500 mx-auto mb-4" />
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Verification Failed</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">Redirecting to login...</p>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
