import { Link } from "react-router";
import { motion } from "motion/react";
import { ArrowLeft, FileX } from "lucide-react";

export function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FDFDFD] dark:bg-[#08080A]">
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 120, damping: 20 }}
        className="text-center px-6"
      >
        <motion.div
          initial={{ scale: 0, rotate: -10 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.1 }}
          className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-[#0047FF]/10 to-[#002299]/10 dark:from-[#4D7FFF]/10 dark:to-[#4D7FFF]/5 flex items-center justify-center"
        >
          <FileX className="w-10 h-10 text-[#0047FF] dark:text-[#4D7FFF]" />
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-5xl font-extrabold text-gray-900 dark:text-white tracking-tight mb-2"
          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
        >
          404
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-lg text-gray-500 dark:text-gray-400 mb-8"
        >
          This page seems to have vanished like wet ink.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Link
            to="/"
            className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-gradient-to-r from-[#0047FF] to-[#002299] hover:from-[#003BD9] hover:to-[#001A80] text-white font-medium shadow-[0_4px_16px_-2px_rgba(0,71,255,0.4)] transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
        </motion.div>
      </motion.div>
    </div>
  );
}
