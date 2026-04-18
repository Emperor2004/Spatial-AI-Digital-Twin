"use client"

import { useRef, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, OrbitControls, Environment, Grid, Sphere } from '@react-three/drei';
import { useDashboardStore, WorkerRisk } from '@/store/useDashboardStore';
import * as THREE from 'three';

const getRiskColor = (risk: WorkerRisk) => {
  switch (risk) {
    case 'LOW': return '#22c55e'; // Green
    case 'MEDIUM': return '#eab308'; // Yellow
    case 'HIGH': return '#f97316'; // Orange
    case 'CRITICAL': return '#ef4444'; // Red
    default: return '#ffffff';
  }
};

const WorkerHumanoid = ({ color, selected }: { color: string, selected: boolean }) => {
  const groupRef = useRef<THREE.Group>(null);
  
  const materialConfigs = {
    color,
    emissive: color,
    emissiveIntensity: selected ? 2 : 0.8,
    roughness: 0.1,
    metalness: 0.9,
  };

  const darkMaterial = {
    color: '#222',
    roughness: 0.8,
    metalness: 0.2,
  };

  return (
    <group ref={groupRef} position={[0, -0.4, 0]} scale={0.5}>
      <group position={[0, 2.8, 0]}>
        <mesh>
          <boxGeometry args={[0.5, 0.5, 0.5]} />
          <meshStandardMaterial {...materialConfigs} />
        </mesh>
        <mesh position={[0, 0.05, 0.26]}>
          <boxGeometry args={[0.4, 0.15, 0.05]} />
          <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={2} />
        </mesh>
      </group>
      <mesh position={[0, 1.8, 0]}>
        <cylinderGeometry args={[0.4, 0.3, 1.2, 4]} />
        <meshStandardMaterial {...materialConfigs} />
      </mesh>
      <mesh position={[0, 1.9, 0.25]}>
        <boxGeometry args={[0.2, 0.2, 0.1]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={3} />
      </mesh>
      <mesh position={[0, 2.2, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.15, 0.15, 1.2, 8]} />
        <meshStandardMaterial {...darkMaterial} />
      </mesh>
      <mesh position={[-0.7, 1.5, 0]}>
        <boxGeometry args={[0.2, 1.2, 0.2]} />
        <meshStandardMaterial {...materialConfigs} />
      </mesh>
      <mesh position={[0.7, 1.5, 0]}>
        <boxGeometry args={[0.2, 1.2, 0.2]} />
        <meshStandardMaterial {...materialConfigs} />
      </mesh>
      <mesh position={[0, 1.1, 0]}>
        <boxGeometry args={[0.6, 0.3, 0.3]} />
        <meshStandardMaterial {...darkMaterial} />
      </mesh>
      <mesh position={[-0.2, 0.5, 0]}>
        <boxGeometry args={[0.25, 1.0, 0.25]} />
        <meshStandardMaterial {...materialConfigs} />
      </mesh>
      <mesh position={[0.2, 0.5, 0]}>
        <boxGeometry args={[0.25, 1.0, 0.25]} />
        <meshStandardMaterial {...materialConfigs} />
      </mesh>
    </group>
  );
};

const WorkerNode = ({ id, position, risk, selected }: { id: string, position: [number, number, number], risk: WorkerRisk, selected: boolean }) => {
  const color = getRiskColor(risk);
  
  return (
    <Float speed={2} rotationIntensity={0.2} floatIntensity={0.5} floatingRange={[-0.1, 0.1]}>
      <group position={position}>
        <WorkerHumanoid color={color} selected={selected} />
        {selected && (
          <Sphere args={[1.5, 16, 16]}>
            <meshBasicMaterial color="#ffffff" wireframe transparent opacity={0.2} />
          </Sphere>
        )}
      </group>
    </Float>
  );
};

const MachineBoundary = ({ position, radius }: { position: [number, number, number], radius: number }) => {
  return (
    <group position={[position[0], 0, position[2]]}>
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius - 0.1, radius, 64]} />
        <meshBasicMaterial color="#ef4444" transparent opacity={0.3} side={2} />
      </mesh>
    </group>
  );
};

const HeavyMachine = ({ position }: { position: [number, number, number] }) => {
  const groupRef = useRef<THREE.Group>(null);
  const radarRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (radarRef.current) {
      radarRef.current.rotation.y = state.clock.elapsedTime * 0.5;
    }
  });

  const bodyMaterial = { color: '#3a3a3a', metalness: 0.8, roughness: 0.3 };
  const accentMaterial = { color: '#1e293b', metalness: 0.9, roughness: 0.1 };

  return (
    <group position={position}>
      <group ref={groupRef}>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[2, 2.2, 0.4, 8]} />
          <meshStandardMaterial {...bodyMaterial} />
        </mesh>
        <mesh position={[0, 1.5, 0]}>
          <cylinderGeometry args={[1.2, 1.5, 2.2, 16]} />
          <meshStandardMaterial {...bodyMaterial} />
        </mesh>
        <mesh position={[0, 1.0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.4, 0.1, 16, 32]} />
          <meshStandardMaterial color="#0ea5e9" emissive="#0ea5e9" emissiveIntensity={2} />
        </mesh>
        <mesh position={[0, 2.0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.25, 0.1, 16, 32]} />
          <meshStandardMaterial color="#0ea5e9" emissive="#0ea5e9" emissiveIntensity={2} />
        </mesh>
        
        {/* Radar bound robustly to ref */}
        <group position={[0, 2.8, 0]} ref={radarRef}>
          <mesh>
            <sphereGeometry args={[0.6, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial {...accentMaterial} />
          </mesh>
          <mesh position={[0.4, 0.5, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 1.0, 8]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
          <mesh position={[-0.4, 0.3, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.6, 8]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
        </group>

        <mesh position={[1.3, 1.2, 0]}>
          <boxGeometry args={[0.6, 1.8, 1.0]} />
          <meshStandardMaterial {...accentMaterial} />
        </mesh>
        <mesh position={[-1.3, 1.2, 0]}>
          <boxGeometry args={[0.6, 1.8, 1.0]} />
          <meshStandardMaterial {...accentMaterial} />
        </mesh>
        <mesh position={[1.0, 2.2, 0]} rotation={[0, 0, Math.PI / 4]}>
          <cylinderGeometry args={[0.05, 0.05, 1.0]} />
          <meshStandardMaterial {...bodyMaterial} />
        </mesh>
        <mesh position={[-1.0, 2.2, 0]} rotation={[0, 0, -Math.PI / 4]}>
          <cylinderGeometry args={[0.05, 0.05, 1.0]} />
          <meshStandardMaterial {...bodyMaterial} />
        </mesh>
      </group>
    </group>
  );
};

const SceneElements = () => {
  const workers = useDashboardStore((state) => state.workers);
  const selectedWorkerId = useDashboardStore((state) => state.selectedWorkerId);

  return (
    <>
      <Environment preset="city" />
      <Grid infiniteGrid fadeDistance={40} sectionColor="#333333" cellColor="#111111" position={[0, -0.1, 0]} />
      <MachineBoundary position={[0, 0, 0]} radius={3.0} />
      <HeavyMachine position={[0, 0, 0]} />
      <MachineBoundary position={[8, 0, 8]} radius={3.0} />
      <HeavyMachine position={[8, 0, 8]} />

      {workers.map((w) => (
        <WorkerNode
          key={w.worker_id}
          id={w.worker_id}
          position={[w.position_3d.x, w.position_3d.y, w.position_3d.z]}
          risk={w.risk_level}
          selected={w.worker_id === selectedWorkerId}
        />
      ))}
    </>
  );
};

export default function Scene3D() {
  return (
    <div className="absolute inset-0 z-0 bg-black">
      <Canvas camera={{ position: [0, 10, 15], fov: 50 }}>
        <color attach="background" args={['#050505']} />
        <ambientLight intensity={0.2} />
        <directionalLight position={[10, 10, 5]} intensity={1} color="#ffffff" />
        
        {/* Wrap in suspense to catch threejs load pausing */}
        <Suspense fallback={null}>
          <SceneElements />
        </Suspense>

        <OrbitControls enablePan={false} minPolarAngle={Math.PI / 4} maxPolarAngle={Math.PI / 2.1} maxDistance={30} minDistance={5} />
      </Canvas>
    </div>
  );
}
