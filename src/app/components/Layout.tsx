import { Link, Outlet, useLocation } from "react-router";
import { LayoutDashboard, Package, FileText, Settings, LogOut, Menu, X, Moon, Sun, Users } from "lucide-react";
import { motion, AnimatePresence, LazyMotion, domAnimation, domMax } from "motion/react";
import { useState, useEffect } from "react";
import { useAuth } from "@/app/context/AuthContext";
import { cn } from "./ui/utils";
import { toast } from "sonner";
import { useReducedMotion } from "@/lib/useReducedMotion";

/* ── April.ink Logo Mark ── */
function AprilLogo({ size = "default" }: { size?: "default" | "small" }) {
  return (
    <div className="flex items-center gap-2.5">
      {/* Original Icon */}
      <motion.div
        className={`${
          size === "small" ? "w-7 h-7" : "w-10 h-10"
        } rounded-full bg-gradient-to-br from-[#0047FF] to-[#002299] flex items-center justify-center shadow-[0_4px_16px_-2px_rgba(0,71,255,0.4)]`}
        whileHover={{ scale: 1.05, rotate: 10 }}
        transition={{ type: "spring", stiffness: 300 }}
      >
        <div
          className={`${
            size === "small" ? "w-3 h-3 border-[1.5px]" : "w-[18px] h-[18px] border-2"
          } rounded-full border-white`}
        />
      </motion.div>

      {/* Wordmark */}
      <div className="flex items-baseline">
        <span
          className="text-[15px] font-extrabold text-gray-900 dark:text-white tracking-tight"
          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
        >
          April
        </span>
        <span
          className="text-[15px] font-medium text-gray-400 dark:text-gray-500 tracking-tight"
          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
        >
          .ink
        </span>
      </div>
    </div>
  );
}

export function Layout() {
  const location = useLocation();
  const { user, profile, signOut } = useAuth();
  const reducedMotion = useReducedMotion();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isDark, setIsDark] = useState(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("april-ink-theme");
      if (stored) return stored === "dark";
      return window.matchMedia("(prefers-color-scheme: dark)").matches;
    }
    return false;
  });

  useEffect(() => {
    if (reducedMotion) {
      document.documentElement.classList.add("reduced-motion");
    } else {
      document.documentElement.classList.remove("reduced-motion");
    }
  }, [reducedMotion]);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("april-ink-theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("april-ink-theme", "light");
    }
  }, [isDark]);

  const navItems = [
    { path: "/", label: "Dashboard", icon: LayoutDashboard },
    { path: "/inventory", label: "Inventory", icon: Package },
    { path: "/invoicing", label: "Invoicing", icon: FileText },
    { path: "/vendors", label: "Vendors", icon: Users },
    { path: "/settings", label: "Settings", icon: Settings },
  ];

  const handleSignOut = async () => {
    await signOut();
    toast.success("Signed out successfully");
  };

  const businessName = profile?.business_name || "My Business";
  const userEmail = user?.email || "";

  return (
    <div className="flex h-screen bg-[#FDFDFD] dark:bg-[#08080A] transition-colors duration-500">
      {/* Mobile overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/20 dark:bg-black/50 backdrop-blur-sm z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed lg:static inset-y-0 left-0 z-50 w-[280px] flex flex-col transition-transform duration-300 lg:translate-x-0",
          "bg-white/60 dark:bg-white/[0.02] backdrop-blur-2xl",
          "border-r border-black/[0.04] dark:border-white/[0.04]",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Brand */}
        <div className="p-6 pb-4 flex items-center justify-between">
          <div>
            <AprilLogo />
            <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1 ml-[46px]">{businessName}</p>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1 text-gray-400 hover:text-gray-600" aria-label="Close sidebar">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-2">
          <div className="space-y-1">
            {navItems.map((item, index) => {
              const Icon = item.icon;
              const isActive = item.path === "/"
                ? location.pathname === "/"
                : location.pathname.startsWith(item.path);

              return (
                <motion.div
                  key={item.path}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05, type: "spring", stiffness: 200 }}
                >
                  <Link
                    to={item.path}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-4 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-200 relative",
                      isActive
                        ? "bg-[#0047FF]/[0.07] dark:bg-[#4D7FFF]/[0.1] text-[#0047FF] dark:text-[#4D7FFF] shadow-[0_1px_3px_rgba(0,71,255,0.06)]"
                        : "text-gray-500 dark:text-gray-400 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] hover:text-gray-900 dark:hover:text-white"
                    )}
                  >
                    <Icon className="w-[18px] h-[18px]" />
                    <span>{item.label}</span>
                    {isActive && (
                      <motion.div
                        layoutId="activeNav"
                        className="absolute left-0 w-[3px] h-5 bg-[#0047FF] dark:bg-[#4D7FFF] rounded-r-full"
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                      />
                    )}
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </nav>

        {/* Footer */}
        <div className="p-4 space-y-3 border-t border-black/[0.04] dark:border-white/[0.04]">
          {/* Theme toggle */}
          <button
            onClick={() => setIsDark(!isDark)}
            className="flex items-center gap-3 w-full px-4 py-2.5 rounded-xl text-[13px] font-medium text-gray-500 dark:text-gray-400 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition-all"
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          >
            <motion.div
              key={isDark ? "moon" : "sun"}
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 200 }}
            >
              {isDark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            </motion.div>
            <span>{isDark ? "Light Mode" : "Dark Mode"}</span>
          </button>

          {/* User info & logout */}
          <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-black/[0.02] dark:bg-white/[0.02]">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0047FF] to-[#002299] flex items-center justify-center text-white text-[11px] font-bold">
              {userEmail.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-medium text-gray-900 dark:text-white truncate">
                {userEmail}
              </p>
            </div>
            <motion.button
              onClick={handleSignOut}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              className="ink-vibrate p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </motion.button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        {/* Mobile header */}
        <div className="lg:hidden sticky top-0 z-30 flex items-center gap-3 p-4 bg-[#FDFDFD]/80 dark:bg-[#08080A]/80 backdrop-blur-xl border-b border-black/[0.04] dark:border-white/[0.04]">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-xl text-gray-600 dark:text-gray-400 hover:bg-black/[0.04] dark:hover:bg-white/[0.04]"
            aria-label="Open sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>
          <AprilLogo size="small" />
        </div>

        <Outlet />
      </main>
    </div>
  );
}
