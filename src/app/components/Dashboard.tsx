import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { TrendingUp, TrendingDown, AlertTriangle, Package, DollarSign, FileText, ArrowUpRight } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { useAuth } from "@/app/context/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import { Link } from "react-router";

interface StatCard {
  label: string;
  value: string;
  change?: string;
  changeType?: "up" | "down" | "neutral";
  icon: React.ElementType;
  gradient: string;
  iconBg: string;
}

interface TopProduct {
  name: string;
  units: number;
  revenue: number;
}

export function Dashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [totalSales, setTotalSales] = useState(0);
  const [totalOrders, setTotalOrders] = useState(0);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [totalProducts, setTotalProducts] = useState(0);
  const [revenueData, setRevenueData] = useState<{ day: string; sales: number }[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);

  useEffect(() => {
    if (user) fetchDashboardData();
  }, [user]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // Fetch inventory stats
      const { data: inventory } = await supabase
        .from("inventory")
        .select("*")
        .eq("user_id", user!.id);

      if (inventory) {
        setTotalProducts(inventory.length);
        setLowStockCount(inventory.filter((item) => item.stock > 0 && item.stock < 10).length);
      }

      // Fetch invoices for revenue data
      const { data: invoices } = await supabase
        .from("invoices")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: true });

      if (invoices) {
        setTotalOrders(invoices.length);
        setTotalSales(invoices.reduce((sum, inv) => sum + Number(inv.total), 0));

        // Group invoices by day for the chart
        const grouped: Record<string, number> = {};
        invoices.forEach((inv) => {
          const day = new Date(inv.created_at).getDate().toString();
          grouped[day] = (grouped[day] || 0) + Number(inv.total);
        });

        const chartData = Object.entries(grouped)
          .map(([day, sales]) => ({ day, sales }))
          .sort((a, b) => parseInt(a.day) - parseInt(b.day));

        setRevenueData(chartData);
      }

      // Fetch top selling products from invoice items
      const { data: allInvoiceIds } = await supabase
        .from("invoices")
        .select("id")
        .eq("user_id", user!.id);

      if (allInvoiceIds && allInvoiceIds.length > 0) {
        const { data: items } = await supabase
          .from("invoice_items")
          .select("*")
          .in("invoice_id", allInvoiceIds.map((i) => i.id));

        if (items) {
          const productMap: Record<string, { units: number; revenue: number }> = {};
          items.forEach((item) => {
            const key = item.name;
            if (!productMap[key]) productMap[key] = { units: 0, revenue: 0 };
            productMap[key].units += item.quantity;
            productMap[key].revenue += Number(item.amount);
          });

          const sorted = Object.entries(productMap)
            .map(([name, data]) => ({ name, ...data }))
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 5);

          setTopProducts(sorted);
        }
      }
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  const stats: StatCard[] = [
    {
      label: "Total Revenue",
      value: `₹${totalSales.toLocaleString("en-IN")}`,
      icon: DollarSign,
      gradient: "from-blue-500 to-blue-600",
      iconBg: "bg-blue-500/10 dark:bg-blue-400/10",
    },
    {
      label: "Invoices",
      value: totalOrders.toString(),
      icon: FileText,
      gradient: "from-emerald-500 to-emerald-600",
      iconBg: "bg-emerald-500/10 dark:bg-emerald-400/10",
    },
    {
      label: "Low Stock",
      value: lowStockCount.toString(),
      changeType: lowStockCount > 0 ? "down" : "neutral",
      icon: AlertTriangle,
      gradient: "from-amber-500 to-orange-500",
      iconBg: "bg-amber-500/10 dark:bg-amber-400/10",
    },
    {
      label: "Products",
      value: totalProducts.toString(),
      icon: Package,
      gradient: "from-violet-500 to-purple-600",
      iconBg: "bg-violet-500/10 dark:bg-violet-400/10",
    },
  ];

  const containerVariants = {
    hidden: {},
    show: {
      transition: { staggerChildren: 0.08 },
    },
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 30, scale: 0.95 },
    show: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { type: "spring", stiffness: 120, damping: 18 },
    },
  };

  // Skeleton loader
  if (loading) {
    return (
      <div className="p-6 md:p-8 space-y-6">
        <div className="h-8 w-48 bg-gray-200/60 dark:bg-white/[0.04] rounded-xl animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-[120px] bg-gray-200/40 dark:bg-white/[0.03] rounded-2xl animate-pulse" />
          ))}
        </div>
        <div className="h-[320px] bg-gray-200/40 dark:bg-white/[0.03] rounded-2xl animate-pulse" />
      </div>
    );
  }

  const hasData = totalProducts > 0 || totalOrders > 0;

  return (
    <div className="p-6 md:p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-8"
      >
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">Dashboard</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Your business at a glance</p>
      </motion.div>

      {!hasData ? (
        /* Empty state / Onboarding */
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 100, damping: 20 }}
          className="flex flex-col items-center justify-center py-20"
        >
          <motion.div
            className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500/10 to-purple-500/10 dark:from-blue-500/5 dark:to-purple-500/5 flex items-center justify-center mb-6"
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
          >
            <Package className="w-10 h-10 text-blue-500/60 dark:text-blue-400/50" />
          </motion.div>
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Welcome to your dashboard</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center max-w-sm mb-6">
            Start by adding products to your inventory. Your analytics will populate as you create invoices.
          </p>
          <div className="flex gap-3">
            <Link
              to="/inventory"
              className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white text-sm font-medium rounded-xl shadow-[0_4px_16px_-2px_rgba(59,130,246,0.4)] hover:shadow-[0_6px_24px_-2px_rgba(59,130,246,0.5)] transition-all"
            >
              Add Products
            </Link>
            <Link
              to="/settings"
              className="px-5 py-2.5 bg-gray-100 dark:bg-white/[0.06] text-gray-700 dark:text-gray-300 text-sm font-medium rounded-xl hover:bg-gray-200 dark:hover:bg-white/[0.08] transition-all"
            >
              Setup Profile
            </Link>
          </div>
        </motion.div>
      ) : (
        <>
          {/* Stat Cards */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8"
          >
            {stats.map((stat) => {
              const Icon = stat.icon;
              const isAlert = stat.label === "Low Stock" && lowStockCount > 0;

              return (
                <motion.div key={stat.label} variants={cardVariants}>
                  <Card className="glass-card air-shadow border-0 rounded-2xl overflow-hidden group hover:translate-y-[-2px] transition-transform duration-300">
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <p className="text-[12px] font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                            {stat.label}
                          </p>
                          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mt-2 tracking-tight">
                            {stat.value}
                          </h3>
                        </div>
                        <div className={`w-10 h-10 rounded-xl ${stat.iconBg} flex items-center justify-center`}>
                          <Icon className={`w-5 h-5 text-${stat.gradient.includes("blue") ? "blue" : stat.gradient.includes("emerald") ? "emerald" : stat.gradient.includes("amber") ? "amber" : "violet"}-600 dark:text-${stat.gradient.includes("blue") ? "blue" : stat.gradient.includes("emerald") ? "emerald" : stat.gradient.includes("amber") ? "amber" : "violet"}-400`} />
                          {isAlert && <div className="absolute top-3 right-3 glow-amber" />}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </motion.div>

          {/* Revenue Chart */}
          {revenueData.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, type: "spring", stiffness: 100 }}
              className="mb-8"
            >
              <Card className="glass-card air-shadow border-0 rounded-2xl overflow-hidden">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-bold text-gray-900 dark:text-white">Revenue Trend</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <AreaChart data={revenueData}>
                      <defs>
                        <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.25} />
                          <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis
                        dataKey="day"
                        stroke="#94a3b8"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        stroke="#94a3b8"
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                      />
                      <Tooltip
                        formatter={(value: number) => [`₹${value.toLocaleString("en-IN")}`, "Revenue"]}
                        contentStyle={{
                          backgroundColor: "rgba(255,255,255,0.9)",
                          backdropFilter: "blur(8px)",
                          border: "1px solid rgba(0,0,0,0.06)",
                          borderRadius: "12px",
                          boxShadow: "0 8px 24px -4px rgba(0,0,0,0.08)",
                          fontSize: "12px",
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="sales"
                        stroke="#3b82f6"
                        strokeWidth={2.5}
                        fill="url(#salesGradient)"
                        dot={false}
                        activeDot={{ r: 5, fill: "#3b82f6", stroke: "#fff", strokeWidth: 2 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Top Selling Products */}
          {topProducts.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, type: "spring", stiffness: 100 }}
            >
              <Card className="glass-card air-shadow border-0 rounded-2xl overflow-hidden">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-bold text-gray-900 dark:text-white">Top Products</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {topProducts.map((product, index) => (
                      <motion.div
                        key={product.name}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.5 + index * 0.05 }}
                        className="flex items-center gap-4 p-3.5 rounded-xl bg-gray-50/60 dark:bg-white/[0.02] hover:bg-gray-100/60 dark:hover:bg-white/[0.04] transition-colors"
                      >
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white flex items-center justify-center text-[11px] font-bold shadow-[0_2px_8px_-2px_rgba(59,130,246,0.4)]">
                          {index + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-semibold text-gray-900 dark:text-white truncate">{product.name}</h4>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                            {product.units} units • ₹{product.revenue.toLocaleString("en-IN")}
                          </p>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-emerald-500" />
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </>
      )}
    </div>
  );
}