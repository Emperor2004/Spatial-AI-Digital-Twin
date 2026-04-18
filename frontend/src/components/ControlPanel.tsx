"use client"

import { useDashboardStore } from "@/store/useDashboardStore";
import { motion } from "framer-motion";
import { Play, Square, Video, UploadCloud } from "lucide-react";

export default function ControlPanel() {
  const { appState, setAppState, startMockSimulation, stopMockSimulation } = useDashboardStore();

  const handleUpload = () => {
    // Mock upload
    setAppState('UPLOADED');
  };

  const handleStart = () => {
    // Start simulation
    setAppState('PROCESSING');
    setTimeout(() => {
      startMockSimulation();
    }, 1000); // 1s fake processing delay
  };

  const handleStop = () => {
    stopMockSimulation();
  };

  return (
    <motion.div 
      initial={{ y: -30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="glass-panel px-6 py-4 flex items-center justify-between w-[800px] max-w-full"
    >
      <div className="flex items-center gap-3">
        <Video className="text-indigo-400 w-6 h-6" />
        <div>
          <h1 className="text-white font-bold tracking-widest uppercase text-sm">Spatial AI Core</h1>
          <div className="flex items-center gap-2 mt-1">
            <span className="relative flex h-2 w-2">
              {appState === 'LIVE' && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>}
              <span className={`relative inline-flex rounded-full h-2 w-2 ${appState === 'LIVE' ? 'bg-green-500' : 'bg-gray-500'}`}></span>
            </span>
            <span className="text-[10px] text-white/50 font-mono tracking-widest uppercase">{appState}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 bg-white/5 p-1.5 rounded-lg border border-white/5">
        <button 
          onClick={handleUpload}
          disabled={appState !== 'IDLE'}
          className={`flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold transition-all ${
            appState === 'IDLE' 
              ? 'bg-blue-500/20 text-blue-300 hover:bg-blue-500/30' 
              : 'text-white/20 cursor-not-allowed'
          }`}
        >
          <UploadCloud className="w-4 h-4" />
          Upload Feed
        </button>

        <button 
          onClick={handleStart}
          disabled={appState !== 'UPLOADED'}
          className={`flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold transition-all ${
            appState === 'UPLOADED' 
              ? 'bg-green-500/20 text-green-300 hover:bg-green-500/30' 
              : 'text-white/20 cursor-not-allowed'
          }`}
        >
          <Play className="w-4 h-4" />
          Start Processing
        </button>

        <button 
          onClick={handleStop}
          disabled={appState === 'IDLE' || appState === 'UPLOADED'}
          className={`flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold transition-all ${
            appState !== 'IDLE' && appState !== 'UPLOADED'
              ? 'bg-red-500/20 text-red-300 hover:bg-red-500/30' 
              : 'text-white/20 cursor-not-allowed'
          }`}
        >
          <Square className="w-4 h-4" />
          Stop Stop
        </button>
      </div>
    </motion.div>
  );
}
