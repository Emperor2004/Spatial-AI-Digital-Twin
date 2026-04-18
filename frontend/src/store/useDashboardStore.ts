import { create } from 'zustand';

export type WorkerRisk = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface Position3D {
  x: number;
  y: number;
  z: number;
}

export interface Worker {
  worker_id: string;
  position_3d: Position3D;
  distance_to_machine: number;
  risk_level: WorkerRisk;
  timestamp: string;
}

export interface Alert {
  alert_id: string;
  type: string;
  worker_id: string;
  severity: WorkerRisk;
  message: string;
  time: string;
}

export type AppState = 'IDLE' | 'UPLOADED' | 'PROCESSING' | 'LIVE' | 'ERROR';

interface DashboardState {
  appState: AppState;
  workers: Worker[];
  alerts: Alert[];
  selectedWorkerId: string | null;
  stats: {
    totalWorkers: number;
    activeUnsafe: number;
    totalAlerts: number;
  };

  mockInterval: NodeJS.Timeout | null;

  setAppState: (state: AppState) => void;
  selectWorker: (id: string | null) => void;
  
  // Real-time Event Simulation
  startMockSimulation: () => void;
  stopMockSimulation: () => void;
  
  // Handlers for actual WebSockets
  handleWorkerUpdate: (worker: Worker) => void;
  handleNewAlert: (alert: Alert) => void;
}

const mockWorkers: Worker[] = Array.from({ length: 15 }).map((_, i) => ({
  worker_id: `w_${i}`,
  position_3d: { x: (Math.random() - 0.5) * 20, y: 0.5, z: (Math.random() - 0.5) * 20 },
  distance_to_machine: Math.random() * 10,
  risk_level: 'LOW',
  timestamp: new Date().toISOString(),
}));

export const useDashboardStore = create<DashboardState>((set, get) => ({
  appState: 'IDLE',
  workers: [],
  alerts: [],
  selectedWorkerId: null,
  stats: {
    totalWorkers: 0,
    activeUnsafe: 0,
    totalAlerts: 0,
  },
  mockInterval: null,

  setAppState: (state) => set({ appState: state }),
  selectWorker: (id) => set({ selectedWorkerId: id }),

  startMockSimulation: () => {
    // Basic initial simulation state
    set({ appState: 'LIVE', workers: mockWorkers });

    const interval = setInterval(() => {
      set((state) => {
        const updatedWorkers = state.workers.map(w => {
          // Add some smooth random movement
          const newPos = {
            x: w.position_3d.x + (Math.random() - 0.5) * 0.4,
            y: 0.5,
            z: w.position_3d.z + (Math.random() - 0.5) * 0.4,
          };
          
          // Machines are at [0,0] and [8, 8] - calculate distances
          const dist1 = Math.sqrt(newPos.x * newPos.x + newPos.z * newPos.z);
          const dist2 = Math.sqrt((newPos.x - 8) ** 2 + (newPos.z - 8) ** 2);
          const minD = Math.min(dist1, dist2);

          let risk: WorkerRisk = 'LOW';
          if (minD < 1.0) risk = 'CRITICAL';
          else if (minD < 3.0) risk = 'HIGH';
          else if (minD < 6.0) risk = 'MEDIUM';

          return {
            ...w,
            position_3d: newPos,
            distance_to_machine: minD,
            risk_level: risk,
            timestamp: new Date().toISOString()
          };
        });

        // Generate mock alerts for HIGH/CRITICAL risks
        const unsafeCount = updatedWorkers.filter(w => w.risk_level === 'HIGH' || w.risk_level === 'CRITICAL').length;
        
        let newAlerts = [...state.alerts];
        updatedWorkers.forEach(w => {
          if (w.risk_level === 'CRITICAL' && Math.random() > 0.9) { // 10% chance per tick to generate an alert if critical
            newAlerts.unshift({
              alert_id: `a_${Date.now()}_${w.worker_id}`,
              type: 'PROXIMITY_DANGER',
              worker_id: w.worker_id,
              severity: 'CRITICAL',
              message: 'Worker too close to machine',
              time: new Date().toISOString()
            });
          }
        });

        // Limit maximum alerts stored
        if (newAlerts.length > 50) newAlerts = newAlerts.slice(0, 50);

        return {
          workers: updatedWorkers,
          alerts: newAlerts,
          stats: {
            totalWorkers: updatedWorkers.length,
            activeUnsafe: unsafeCount,
            totalAlerts: newAlerts.length,
          }
        };
      });
    }, 1000);

    set({ mockInterval: interval });
  },

  stopMockSimulation: () => {
    const { mockInterval } = get();
    if (mockInterval) clearInterval(mockInterval);
    set({ appState: 'IDLE', workers: [], alerts: [], mockInterval: null, stats: { totalWorkers: 0, activeUnsafe: 0, totalAlerts: 0 }});
  },

  handleWorkerUpdate: (worker) => {
    set((state) => {
      const exists = state.workers.find(w => w.worker_id === worker.worker_id);
      let updatedWorkers;
      if (exists) {
        updatedWorkers = state.workers.map(w => w.worker_id === worker.worker_id ? worker : w);
      } else {
        updatedWorkers = [...state.workers, worker];
      }
      return { workers: updatedWorkers };
    });
  },

  handleNewAlert: (alert) => {
    set((state) => {
      const newAlerts = [alert, ...state.alerts].slice(0, 50);
      return { 
        alerts: newAlerts,
        stats: {
          ...state.stats,
          totalAlerts: newAlerts.length
        }
      };
    });
  }
}));
