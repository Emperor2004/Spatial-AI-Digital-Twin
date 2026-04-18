"use client"

import { useDashboardStore } from "@/store/useDashboardStore";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, Info, Bell, ShieldAlert } from "lucide-react";

export default function AlertsPanel() {
  const alerts = useDashboardStore((state) => state.alerts);
  const selectWorker = useDashboardStore((state) => state.selectWorker);

  return (
    <motion.div 
      initial={{ x: 50, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      className="glass-panel w-80 h-full max-h-[80vh] flex flex-col pt-4 overflow-hidden"
    >
      <div className="px-5 pb-3 border-b border-white/10 flex items-center gap-2">
        <Bell className="w-5 h-5 text-indigo-400" />
        <h2 className="text-lg font-semibold tracking-wide text-white">Live Alerts</h2>
        <div className="ml-auto bg-red-500/20 text-red-400 text-xs px-2 py-1 rounded-full font-bold">
          {alerts.length}
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        <AnimatePresence>
          {alerts.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              className="text-white/50 text-center mt-10"
            >
              No active alerts
            </motion.div>
          ) : (
            alerts.map((alert) => (
              <motion.div
                key={alert.alert_id}
                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                onClick={() => selectWorker(alert.worker_id)}
                className={`p-3 rounded-lg border cursor-pointer glass-panel-hover transition-colors ${
                  alert.severity === 'CRITICAL' 
                    ? 'border-red-500/50 bg-red-500/10' 
                    : 'border-yellow-500/50 bg-yellow-500/10'
                }`}
              >
                <div className="flex items-start gap-3">
                  {alert.severity === 'CRITICAL' ? (
                    <ShieldAlert className="w-5 h-5 text-red-400 mt-0.5 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-yellow-400 mt-0.5 shrink-0" />
                  )}
                  <div>
                    <h3 className={`text-sm font-bold ${alert.severity === 'CRITICAL' ? 'text-red-400 text-glow-red' : 'text-yellow-400'}`}>
                      {alert.type.replace('_', ' ')}
                    </h3>
                    <p className="text-white/80 text-xs mt-1">{alert.message}</p>
                    <div className="flex items-center gap-2 mt-2 text-[10px] text-white/50 font-mono">
                      <span>{new Date(alert.time).toLocaleTimeString()}</span>
                      <span>•</span>
                      <span>ID: {alert.worker_id}</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
