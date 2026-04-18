"use client"

import dynamic from "next/dynamic";
import MainOverlay from "@/components/MainOverlay";

// Prevent SSR for Three.js canvas to avoid reference error to window during build
const Scene3D = dynamic(() => import("@/components/Scene3D"), { ssr: false });

import Link from "next/link";

export default function DashboardPage() {
  return (
    <main className="relative w-screen h-screen overflow-hidden bg-black text-white">
      {/* Background 3D Engine Layer (z-0) */}
      <Scene3D />
      
      {/* Foreground UI Layer (z-10+) */}
      <MainOverlay />

      {/* Analysis shortcut — bottom-right corner, above everything */}
      <Link
        href="/analysis"
        style={{
          position: "fixed",
          bottom: 24,
          right: 24,
          zIndex: 9999,
          background: "#0ea5e9",
          color: "#fff",
          fontWeight: 700,
          fontSize: 13,
          padding: "10px 20px",
          borderRadius: 999,
          textDecoration: "none",
          boxShadow: "0 0 20px rgba(14,165,233,0.5)",
          letterSpacing: "0.05em",
        }}
      >
        VIDEO ANALYSIS →
      </Link>
    </main>
  );
}
