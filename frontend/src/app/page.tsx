"use client"

import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars, MeshDistortMaterial, Float, Sparkles } from '@react-three/drei';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { ArrowRight, Activity, ShieldCheck, Zap } from 'lucide-react';
import { useRef } from 'react';
import * as THREE from 'three';

const AICore = () => {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = state.clock.elapsedTime * 0.2;
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.3;
    }
  });

  return (
    <Float speed={2} rotationIntensity={1} floatIntensity={2}>
      <mesh ref={meshRef}>
        <sphereGeometry args={[2.5, 64, 64]} />
        <MeshDistortMaterial
          color="#0ea5e9"
          emissive="#0369a1"
          emissiveIntensity={1.5}
          roughness={0.2}
          metalness={0.8}
          distort={0.4}
          speed={2.5}
        />
      </mesh>
      {/* Outer energy ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.5, 0.05, 32, 100]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.4} wireframe />
      </mesh>
      <mesh rotation={[Math.PI / 3, Math.PI / 4, 0]}>
        <torusGeometry args={[3.8, 0.02, 16, 100]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.6} />
      </mesh>
      <Sparkles count={300} scale={12} size={3} speed={0.4} opacity={0.6} color="#38bdf8" />
    </Float>
  );
};

export default function LandingPage() {
  return (
    <main className="relative w-screen h-screen overflow-hidden bg-black text-white selection:bg-sky-500/30">
      {/* 3D Background */}
      <div className="absolute inset-0 z-0">
        <Canvas camera={{ position: [0, 0, 10], fov: 45 }}>
          <color attach="background" args={['#020617']} />
          <ambientLight intensity={0.5} />
          <directionalLight position={[10, 10, 5]} intensity={2} color="#ffffff" />
          <Stars radius={100} depth={50} count={6000} factor={5} saturation={0} fade speed={1.5} />
          <AICore />
          <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.8} />
        </Canvas>
      </div>

      {/* UI Overlay */}
      <div className="absolute inset-0 z-10 flex flex-col justify-between p-8 md:p-14 pointer-events-none">
        
        {/* Header */}
        <motion.header 
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="flex justify-between items-center w-full"
        >
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-8 h-8 text-sky-400" />
            <h1 className="text-2xl md:text-3xl font-black tracking-[0.2em] uppercase drop-shadow-lg">
              Spatial<span className="text-sky-400">AI</span> Focus
            </h1>
          </div>
          <div className="hidden md:flex gap-8 text-sm font-semibold text-white/60 tracking-wider">
            <span className="hover:text-white transition-colors cursor-pointer pointer-events-auto">PLATFORM</span>
            <span className="hover:text-white transition-colors cursor-pointer pointer-events-auto">TECHNOLOGY</span>
            <span className="hover:text-white transition-colors cursor-pointer pointer-events-auto">ENTERPRISE</span>
            <Link href="/analysis" className="hover:text-sky-400 text-sky-300 transition-colors pointer-events-auto border border-sky-500/40 px-4 py-1 rounded-full">
              ANALYSIS
            </Link>
          </div>
        </motion.header>

        {/* Hero Content */}
        <div className="flex-1 flex flex-col items-center justify-center text-center max-w-4xl mx-auto">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.2, delay: 0.2 }}
            className="mb-8 inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-sky-500/40 bg-sky-500/10 text-sky-300 text-xs font-bold tracking-widest uppercase backdrop-blur-md shadow-[0_0_30px_rgba(14,165,233,0.3)]"
          >
            <Activity className="w-4 h-4 animate-pulse" />
            Real-Time Engine Online
          </motion.div>
          
          <motion.h2 
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="text-5xl md:text-7xl lg:text-8xl font-black tracking-tighter mb-6 drop-shadow-2xl leading-[1.1]"
          >
            Intelligent Safety <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 via-indigo-400 to-purple-500">
              Digital Twin
            </span>
          </motion.h2>
          
          <motion.p 
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="text-lg md:text-xl text-white/70 mb-10 max-w-2xl font-light leading-relaxed drop-shadow-md"
          >
            Live reinforcement learning and 3D spatial positioning to prevent hazards before they happen. Connect factory cameras, map geometry, and protect your workforce autonomously.
          </motion.p>
          
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="pointer-events-auto flex gap-6"
          >
            <Link href="/dashboard">
              <button className="group relative px-10 py-5 rounded-2xl bg-white text-black font-black text-lg overflow-hidden flex items-center gap-3 transition-all hover:scale-105 active:scale-95 shadow-[0_0_50px_rgba(14,165,233,0.5)]">
                <span className="relative z-10 flex items-center gap-2">
                  Launch Spatial Twin <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-sky-300 to-white opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
            </Link>
          </motion.div>
        </div>

        {/* Footer Features */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.5, delay: 1.2 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-6xl mx-auto border-t border-white/10 pt-10 pb-4"
        >
          <div className="flex gap-5 items-start bg-black/20 p-6 rounded-2xl border border-white/5 backdrop-blur-sm">
            <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400">
              <Zap className="w-7 h-7" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-white mb-1">Low-Latency Feed</h3>
              <p className="text-white/60 text-sm leading-relaxed">Socket-driven spatial coordinate streaming directly integrated with WebGL processing.</p>
            </div>
          </div>
          <div className="flex gap-5 items-start bg-black/20 p-6 rounded-2xl border border-white/5 backdrop-blur-sm">
            <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-white mb-1">Dynamic Risk Zones</h3>
              <p className="text-white/60 text-sm leading-relaxed">Automated collision trajectory detection using embedded AI reinforcement policies.</p>
            </div>
          </div>
          <div className="flex gap-5 items-start bg-black/20 p-6 rounded-2xl border border-white/5 backdrop-blur-sm">
            <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400">
              <Activity className="w-7 h-7" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-white mb-1">Global Site Telemetry</h3>
              <p className="text-white/60 text-sm leading-relaxed">Comprehensive risk mapping analytics aggregating thousands of worker hours daily.</p>
            </div>
          </div>
        </motion.div>
      </div>
    </main>
  );
}
