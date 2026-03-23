import { useState } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import { useAuth } from "@/app/context/AuthContext";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { toast } from "sonner";
import { Mail, Lock, Building2, ArrowRight, Loader2 } from "lucide-react";

export function Login() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (isSignUp) {
        const { error } = await signUp(email, password, businessName);
        if (error) {
          toast.error(error.message);
        } else {
          toast.success("Account created! You can now sign in.");
          setIsSignUp(false);
        }
      } else {
        const { error } = await signIn(email, password);
        if (error) {
          toast.error(error.message);
        } else {
          navigate("/");
        }
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-[#FDFDFD] dark:bg-[#08080A]">
      {/* Ambient ink orbs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          className="absolute w-[500px] h-[500px] rounded-full opacity-[0.06] dark:opacity-[0.04]"
          style={{ background: "radial-gradient(circle, #0047FF, transparent 70%)", top: "-10%", right: "-5%" }}
          animate={{ y: [0, 30, 0], x: [0, -15, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute w-[400px] h-[400px] rounded-full opacity-[0.04] dark:opacity-[0.03]"
          style={{ background: "radial-gradient(circle, #4D7FFF, transparent 70%)", bottom: "-5%", left: "-5%" }}
          animate={{ y: [0, -20, 0], x: [0, 20, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute w-[300px] h-[300px] rounded-full opacity-[0.03] dark:opacity-[0.02]"
          style={{ background: "radial-gradient(circle, #002299, transparent 70%)", top: "50%", left: "30%" }}
          animate={{ y: [0, 15, 0], scale: [1, 1.1, 1] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      {/* Login Card */}
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 100, damping: 20, duration: 0.8 }}
        className="relative z-10 w-full max-w-md mx-4"
      >
        <div className="bg-white/80 dark:bg-white/[0.04] backdrop-blur-2xl rounded-3xl border border-white/50 dark:border-white/[0.06] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.08)] dark:shadow-[0_20px_60px_-15px_rgba(0,0,0,0.5)] p-8 md:p-10">
          {/* April.ink Logo */}
          <motion.div
            className="flex justify-center mb-6"
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.2 }}
          >
            <svg width="56" height="56" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" className="ink-drop-pulse">
              <defs>
                <radialGradient id="loginInkGrad" cx="50%" cy="42%" r="50%">
                  <stop offset="0%" stopColor="#0047FF" />
                  <stop offset="100%" stopColor="#002299" />
                </radialGradient>
              </defs>
              <ellipse cx="18" cy="17" rx="13" ry="14.5" fill="url(#loginInkGrad)" />
              <ellipse cx="13.5" cy="12.5" rx="4" ry="3" fill="white" opacity="0.22" />
              <text
                x="18" y="22"
                textAnchor="middle"
                fill="white"
                fontSize="15"
                fontFamily="'Plus Jakarta Sans', sans-serif"
                fontWeight="800"
                letterSpacing="-0.5"
              >A</text>
            </svg>
          </motion.div>

          {/* Title */}
          <motion.div
            className="text-center mb-8"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.5 }}
          >
            <div className="flex items-baseline justify-center gap-0 mb-2">
              <span
                className="text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                April
              </span>
              <span
                className="text-2xl font-medium text-gray-400 dark:text-gray-500 tracking-tight"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                .ink
              </span>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {isSignUp
                ? "Start managing your business effortlessly"
                : "Business, written better."}
            </p>
          </motion.div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <AnimatePresence mode="wait">
              {isSignUp && (
                <motion.div
                  key="business-name"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <Label htmlFor="businessName" className="text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                    Business Name
                  </Label>
                  <div className="relative mt-1.5">
                    <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      id="businessName"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="Your Business"
                      className="pl-10 h-12 bg-gray-50/80 dark:bg-white/[0.04] border-gray-200/80 dark:border-white/[0.08] rounded-xl focus:ring-2 focus:ring-[#0047FF]/20 focus:border-[#0047FF]/50 transition-all"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div>
              <Label htmlFor="email" className="text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                Email
              </Label>
              <div className="relative mt-1.5">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  required
                  className="pl-10 h-12 bg-gray-50/80 dark:bg-white/[0.04] border-gray-200/80 dark:border-white/[0.08] rounded-xl focus:ring-2 focus:ring-[#0047FF]/20 focus:border-[#0047FF]/50 transition-all"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="password" className="text-xs font-medium text-gray-600 dark:text-gray-400 uppercase tracking-wider">
                Password
              </Label>
              <div className="relative mt-1.5">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={6}
                  className="pl-10 h-12 bg-gray-50/80 dark:bg-white/[0.04] border-gray-200/80 dark:border-white/[0.08] rounded-xl focus:ring-2 focus:ring-[#0047FF]/20 focus:border-[#0047FF]/50 transition-all"
                />
              </div>
            </div>

            <motion.div whileTap={{ scale: 0.98 }}>
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-12 bg-gradient-to-r from-[#0047FF] to-[#002299] hover:from-[#003BD9] hover:to-[#001A80] text-white rounded-xl font-medium shadow-[0_4px_20px_-4px_rgba(0,71,255,0.5)] hover:shadow-[0_8px_30px_-4px_rgba(0,71,255,0.6)] transition-all duration-300"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <span className="flex items-center gap-2">
                    {isSignUp ? "Create Account" : "Sign In"}
                    <ArrowRight className="w-4 h-4" />
                  </span>
                )}
              </Button>
            </motion.div>
          </form>

          {/* Toggle */}
          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => setIsSignUp(!isSignUp)}
              className="text-sm text-gray-500 dark:text-gray-400 hover:text-[#0047FF] dark:hover:text-[#4D7FFF] transition-colors"
            >
              {isSignUp
                ? "Already have an account? Sign in"
                : "Don't have an account? Sign up"}
            </button>
          </div>
        </div>

        {/* Floating footer */}
        <motion.p
          className="text-center text-xs text-gray-400 dark:text-gray-600 mt-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          The fluid way to finance.
        </motion.p>
      </motion.div>
    </div>
  );
}
