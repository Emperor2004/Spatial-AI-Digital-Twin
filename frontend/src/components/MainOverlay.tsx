"use client"

import ControlPanel from "./ControlPanel";
import AnalyticsPanel from "./AnalyticsPanel";
import AlertsPanel from "./AlertsPanel";

export default function MainOverlay() {
  return (
    <div className="absolute inset-0 z-10 pointer-events-none p-6 flex flex-col justify-between overflow-hidden">
      {/* Top Header / Control */}
      <div className="flex justify-center w-full pointer-events-auto">
        <ControlPanel />
      </div>

      {/* Middle Content Layout */}
      <div className="flex-1 flex justify-between items-end py-6 pointer-events-none max-h-[85vh]">
        
        {/* Left Side: Analytics */}
        <div className="w-80 flex flex-col pointer-events-auto pb-4">
          <AnalyticsPanel />
        </div>

        {/* Right Side: Alerts */}
        <div className="w-80 h-full flex flex-col pointer-events-auto">
          <AlertsPanel />
        </div>

      </div>
    </div>
  );
}
