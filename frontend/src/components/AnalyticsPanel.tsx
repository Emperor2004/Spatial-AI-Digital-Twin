"use client"

import { useDashboardStore } from "@/store/useDashboardStore";
import { motion } from "framer-motion";
import { Users, Activity, ShieldCheck, HeartPulse } from "lucide-react";

export default function AnalyticsPanel() {
  const stats = useDashboardStore((state) => state.stats);

  const riskScore = stats.totalWorkers === 0 ? 0 : Math.round((stats.activeUnsafe / stats.totalWorkers) * 100);
  
  return (
    <motion.div 
      initial={{ x: -50, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      className="glass-panel w-80 p-5 flex flex-col gap-5"
    >
      <div className="flex items-center gap-2 border-b border-white/10 pb-3">
        <Activity className="w-5 h-5 text-indigo-400" />
        <h2 className="text-lg font-semibold tracking-wide text-white">Analytics</h2>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Total Workers Block */}
        <div className="bg-white/5 border border-white/10 p-4 rounded-xl flex flex-col items-center justify-center relative overflow-hidden">
          <div className="absolute top-2 right-2 opacity-20"><Users size={24} /></div>
          <span className="text-3xl font-bold text-white text-glow">{stats.totalWorkers}</span>
          <span className="text-xs text-white/60 mt-1 uppercase tracking-wider">Total Active</span>
        </div>

        {/* Unsafe Workers Block */}
        <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-xl flex flex-col items-center justify-center relative overflow-hidden">
          <div className="absolute top-2 right-2 opacity-20 text-red-500"><HeartPulse size={24} /></div>
          <span className={`text-3xl font-bold ${stats.activeUnsafe > 0 ? 'text-red-400 text-glow-red' : 'text-green-400'}`}>
            {stats.activeUnsafe}
          </span>
          <span className="text-xs text-red-200/60 mt-1 uppercase tracking-wider">At Risk</span>
        </div>
      </div>

      <div className="mt-2">
        <div className="flex justify-between items-end mb-2">
          <span className="text-sm text-white/70">Current Site Risk</span>
          <span className={`font-mono font-bold ${riskScore > 20 ? 'text-red-400' : 'text-green-400'}`}>
            {riskScore}%
          </span>
        </div>
        <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${riskScore}%` }}
            className={`h-full ${riskScore > 20 ? 'bg-red-500' : 'bg-green-500'}`}
          />
        </div>
      </div>
      
      {/* Small fake graph for visuals */}
      <div className="h-16 w-full flex items-end gap-1 opacity-50 mt-2">
        {Array.from({ length: 15 }).map((_, i) => (
          <motion.div 
            key={i}
            animate={{ height: `${Math.random() * 100}%` }}
            transition={{ repeat: Infinity, duration: 2 + Math.random(), ease: "easeInOut" }}
            className="flex-1 bg-indigo-500/50 rounded-t-sm"
          />
        ))}
      </div>
    </motion.div>
  );
}
