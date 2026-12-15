import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  BenchmarkComparison,
  Direction,
  EmergencyType,
  HistoricalRun,
  LivePerformanceMetrics,
  SimulationConfig,
  TrafficScenario,
  Vehicle,
} from './types/traffic';
import { SimulationEngine } from './simulation/SimulationEngine';
import { IntersectionCanvas } from './components/IntersectionCanvas';
import { ControlPanel } from './components/ControlPanel';
import { MetricsDashboard } from './components/MetricsDashboard';
import { AnalyticsCharts } from './components/AnalyticsCharts';
import { ComparisonView } from './components/ComparisonView';
import { HistoryAndReports } from './components/HistoryAndReports';
import { AlgorithmTheoryModal } from './components/AlgorithmTheoryModal';
import { Navbar } from './components/Navbar';
import {
  archiveRunToBackend,
  checkGatewayHealth,
  ensureDefaultIntersection,
  fetchRunsFromBackend,
  ingestDirectionalTelemetry,
  syncControlMode,
  syncEmergencyPreemption,
  syncManualPhaseSwitch,
} from './api/trafficApi';

const DEFAULT_CONFIG: SimulationConfig = {
  controlMode: 'adaptive',
  scenario: 'moderate',
  simulationSpeed: 1.0,
  vehicleSpeedKmh: 45,
  simulationDuration: 0,
  minGreenTime: 8,
  maxGreenTime: 45,
  yellowTime: 3.5,
  allRedTime: 2.0,
  fixedGreenTime: {
    northSouth: 25,
    eastWest: 25,
  },
  arrivalRates: {
    north: 30,
    south: 30,
    east: 25,
    west: 25,
  },
  vehicleMix: {
    car: 65,
    bus: 10,
    motorcycle: 15,
    van: 10,
  },
  adaptiveWeights: {
    waitingCount: 1.0,
    waitingTime: 1.0,
    queueLength: 1.0,
    arrivalRate: 0.8,
    starvation: 1.2,
  },
  maxWaitThreshold: 50,
  sensorType: 'inductive_loop',
  enableSensors: true,
};

export default function App() {
  const [config, setConfig] = useState<SimulationConfig>(DEFAULT_CONFIG);
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [activeView, setActiveView] = useState<'simulation' | 'benchmark' | 'reports'>('simulation');
  const [theoryModalOpen, setTheoryModalOpen] = useState<boolean>(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [backendConnected, setBackendConnected] = useState<boolean>(false);

  // Benchmarking State
  const [isBenchmarking, setIsBenchmarking] = useState<boolean>(false);
  const [benchmarkProgress, setBenchmarkProgress] = useState<number>(0);
  const [benchmarkResult, setBenchmarkResult] = useState<BenchmarkComparison | null>(null);

  // Historical runs
  const [historyRuns, setHistoryRuns] = useState<HistoricalRun[]>(() => {
    try {
      const saved = localStorage.getItem('traffic_sim_runs');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Engine reference
  const engineRef = useRef<SimulationEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new SimulationEngine(DEFAULT_CONFIG);
  }
  const engine = engineRef.current;

  // React state snapshots for UI
  const [metrics, setMetrics] = useState<LivePerformanceMetrics>(engine.metrics);
  const [directionStates, setDirectionStates] = useState(engine.directionStates);
  const [signals, setSignals] = useState({
    north: engine.directionStates.north.signal,
    south: engine.directionStates.south.signal,
    east: engine.directionStates.east.signal,
    west: engine.directionStates.west.signal,
  });

  const syncUiFromEngine = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    setMetrics({ ...eng.metrics });
    setDirectionStates({
      north: { ...eng.directionStates.north },
      south: { ...eng.directionStates.south },
      east: { ...eng.directionStates.east },
      west: { ...eng.directionStates.west },
    });
    setSignals({
      north: eng.directionStates.north.signal,
      south: eng.directionStates.south.signal,
      east: eng.directionStates.east.signal,
      west: eng.directionStates.west.signal,
    });
  }, []);

  // Ensure default intersection exists in intersection-service and load backend runs on startup
  useEffect(() => {
    void ensureDefaultIntersection(config.controlMode).then((ok) => {
      if (ok) setBackendConnected(true);
      else void checkGatewayHealth().then(setBackendConnected);
    });
    void fetchRunsFromBackend().then((backendRuns) => {
      if (backendRuns && backendRuns.length > 0) {
        const mapped: HistoricalRun[] = backendRuns.map((r) => ({
          id: `db_${r.id}`,
          timestamp: new Date(r.createdAt).toLocaleString(),
          scenario: r.scenario,
          controlMode: r.controlMode.toLowerCase() === 'fixed' ? 'fixed' : 'adaptive',
          durationSeconds: r.durationSeconds,
          totalThroughput: r.totalThroughput,
          avgWaitTime: r.avgWaitTimeSeconds,
          maxWaitTime: r.maxWaitTimeSeconds,
          maxQueueLength: r.maxQueueLength,
          totalDelay: Math.round(r.avgWaitTimeSeconds * r.totalThroughput),
          fairnessIndex: r.fairnessIndex,
          phaseChanges: 0,
          config: { ...DEFAULT_CONFIG, scenario: r.scenario as TrafficScenario },
        }));
        setHistoryRuns((prev) => (prev.length === 0 ? mapped : prev));
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save history helper
  const handleSaveCurrentRun = useCallback(() => {
    const current = engineRef.current;
    if (!current) return;

    const newRun: HistoricalRun = {
      id: `run_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toLocaleTimeString() + ' ' + new Date().toLocaleDateString(),
      scenario: current.config.scenario,
      controlMode: current.config.controlMode,
      durationSeconds: Math.round(current.metrics.elapsedTime),
      totalThroughput: current.metrics.totalThroughput,
      avgWaitTime: current.metrics.averageWaitTime,
      maxWaitTime: current.metrics.maxWaitTime,
      maxQueueLength: current.metrics.maxQueueLength,
      totalDelay: Math.round(current.metrics.totalDelaySeconds),
      fairnessIndex: current.metrics.directionalFairnessIndex,
      phaseChanges: current.metrics.phaseChangeCount,
      config: { ...current.config },
    };

    void archiveRunToBackend(newRun);

    const updated = [newRun, ...historyRuns.slice(0, 19)];
    setHistoryRuns(updated);
    try {
      localStorage.setItem('traffic_sim_runs', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  }, [historyRuns]);

  const handleClearHistory = () => {
    setHistoryRuns([]);
    localStorage.removeItem('traffic_sim_runs');
  };

  // Main Animation / Physics Loop
  useEffect(() => {
    let animationFrameId: number;
    let lastTime = performance.now();
    let stateSyncTimer = 0;
    let telemetrySyncTimer = 0;

    const loop = (currentTime: number) => {
      const dtMs = currentTime - lastTime;
      lastTime = currentTime;
      const dtSec = Math.min(dtMs / 1000, 0.1);

      if (isRunning && !isBenchmarking && engineRef.current) {
        const eng = engineRef.current;

        if (
          eng.config.simulationDuration > 0 &&
          eng.metrics.elapsedTime >= eng.config.simulationDuration
        ) {
          setIsRunning(false);
          syncUiFromEngine();
        } else {
          eng.step(dtSec);

          stateSyncTimer += dtSec;
          if (stateSyncTimer >= 0.08) {
            stateSyncTimer = 0;
            syncUiFromEngine();
          }

          telemetrySyncTimer += dtSec;
          if (telemetrySyncTimer >= 5.0) {
            telemetrySyncTimer = 0;
            void ingestDirectionalTelemetry(eng.directionStates);
          }
        }
      }

      animationFrameId = requestAnimationFrame(loop);
    };

    animationFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [isRunning, isBenchmarking, syncUiFromEngine]);

  const handleTogglePlayPause = () => {
    if (
      !isRunning &&
      config.simulationDuration > 0 &&
      engine.metrics.elapsedTime >= config.simulationDuration
    ) {
      engine.reset();
      syncUiFromEngine();
      setSelectedVehicle(null);
    }
    setIsRunning((prev) => !prev);
  };

  const handleReset = () => {
    if (engineRef.current) {
      engineRef.current.reset();
      syncUiFromEngine();
      setSelectedVehicle(null);
    }
  };

  const handleUpdateConfig = (newConfig: SimulationConfig) => {
    if (newConfig.controlMode !== config.controlMode) {
      void syncControlMode(newConfig.controlMode);
    }
    setConfig(newConfig);
    if (engineRef.current) {
      engineRef.current.updateConfig(newConfig);
    }
  };

  const handleSpawnEmergency = (
    direction: Direction,
    type: EmergencyType = 'ambulance'
  ) => {
    if (engineRef.current) {
      engineRef.current.spawnEmergencyVehicle(direction, type);
      void syncEmergencyPreemption(true);
      syncUiFromEngine();
    }
  };

  const handleToggleSensor = (direction: Direction) => {
    if (engineRef.current) {
      engineRef.current.toggleSensorWorking(direction);
      syncUiFromEngine();
    }
  };

  const handleManualPhaseSwitch = useCallback(() => {
    if (engineRef.current) {
      engineRef.current.manualPhaseSwitch();
      void syncManualPhaseSwitch();
      syncUiFromEngine();
    }
  }, [syncUiFromEngine]);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

      if (e.key === 'Escape') {
        setTheoryModalOpen(false);
        setSelectedVehicle(null);
        return;
      }

      if (theoryModalOpen || isBenchmarking) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsRunning((prev) => !prev);
      } else if (e.key === 'r' || e.key === 'R') {
        if (engineRef.current) {
          engineRef.current.reset();
          syncUiFromEngine();
          setSelectedVehicle(null);
        }
      } else if (e.key === 'm' || e.key === 'M') {
        setConfig((prev) => {
          const nextMode = prev.controlMode === 'adaptive' ? 'fixed' : 'adaptive';
          const next = { ...prev, controlMode: nextMode } as SimulationConfig;
          engineRef.current?.updateConfig(next);
          return next;
        });
      } else if (e.key === 's' || e.key === 'S') {
        handleManualPhaseSwitch();
      } else if (e.key === 'a' || e.key === 'A') {
        engineRef.current?.spawnEmergencyVehicle('north', 'ambulance');
        syncUiFromEngine();
      } else if (e.key === 'p' || e.key === 'P') {
        engineRef.current?.spawnEmergencyVehicle('east', 'police');
        syncUiFromEngine();
      } else if (e.key === 'f' || e.key === 'F') {
        engineRef.current?.spawnEmergencyVehicle('west', 'fire_engine');
        syncUiFromEngine();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [theoryModalOpen, isBenchmarking, syncUiFromEngine, handleManualPhaseSwitch]);

  // Automated Head-to-Head Benchmarking Runner (Fixed-Time vs Adaptive)
  const handleRunAutomatedBenchmark = async (
    scenario: TrafficScenario,
    testDurationSeconds: number
  ) => {
    setIsBenchmarking(true);
    setBenchmarkProgress(0);

    const benchmarkConfig: SimulationConfig = {
      ...config,
      scenario,
      simulationSpeed: 1.0,
      simulationDuration: 0,
    };

    const benchmarkSeed = 42;

    const fixedEngine = new SimulationEngine({
      ...benchmarkConfig,
      controlMode: 'fixed',
    }, benchmarkSeed);

    const fixedStep = 0.05;
    const totalSteps = Math.round(testDurationSeconds / fixedStep);

    for (let i = 0; i < totalSteps; i++) {
      fixedEngine.step(fixedStep);
      if (i % 200 === 0) {
        setBenchmarkProgress(Math.round((i / (totalSteps * 2)) * 100));
        await new Promise((r) => setTimeout(r, 16));
      }
    }

    const fixedMetrics = {
      avgWaitTime: fixedEngine.metrics.averageWaitTime,
      maxWaitTime: fixedEngine.metrics.maxWaitTime,
      maxQueueLength: fixedEngine.metrics.maxQueueLength,
      totalThroughput: fixedEngine.metrics.totalThroughput,
      totalDelay: fixedEngine.metrics.totalDelaySeconds,
      fairnessIndex: fixedEngine.metrics.directionalFairnessIndex,
      phaseChanges: fixedEngine.metrics.phaseChangeCount,
    };

    const adaptiveEngine = new SimulationEngine({
      ...benchmarkConfig,
      controlMode: 'adaptive',
    }, benchmarkSeed);

    for (let i = 0; i < totalSteps; i++) {
      adaptiveEngine.step(fixedStep);
      if (i % 200 === 0) {
        setBenchmarkProgress(50 + Math.round((i / (totalSteps * 2)) * 100));
        await new Promise((r) => setTimeout(r, 16));
      }
    }

    const adaptiveMetrics = {
      avgWaitTime: adaptiveEngine.metrics.averageWaitTime,
      maxWaitTime: adaptiveEngine.metrics.maxWaitTime,
      maxQueueLength: adaptiveEngine.metrics.maxQueueLength,
      totalThroughput: adaptiveEngine.metrics.totalThroughput,
      totalDelay: adaptiveEngine.metrics.totalDelaySeconds,
      fairnessIndex: adaptiveEngine.metrics.directionalFairnessIndex,
      phaseChanges: adaptiveEngine.metrics.phaseChangeCount,
    };

    const calcPct = (baseline: number, adaptive: number, lowerIsBetter: boolean) => {
      if (baseline === 0) return 0;
      const res = lowerIsBetter
        ? ((baseline - adaptive) / baseline) * 100
        : ((adaptive - baseline) / baseline) * 100;
      return Math.round(res * 10) / 10;
    };

    const comparison: BenchmarkComparison = {
      baselineMode: 'fixed',
      comparisonMode: 'adaptive',
      duration: testDurationSeconds,
      scenario,
      fixedMetrics,
      adaptiveMetrics,
      improvements: {
        avgWaitTime: calcPct(fixedMetrics.avgWaitTime, adaptiveMetrics.avgWaitTime, true),
        maxWaitTime: calcPct(fixedMetrics.maxWaitTime, adaptiveMetrics.maxWaitTime, true),
        maxQueueLength: calcPct(fixedMetrics.maxQueueLength, adaptiveMetrics.maxQueueLength, true),
        totalThroughput: calcPct(fixedMetrics.totalThroughput, adaptiveMetrics.totalThroughput, false),
        totalDelay: calcPct(fixedMetrics.totalDelay, adaptiveMetrics.totalDelay, true),
        fairnessIndex:
          Math.round((adaptiveMetrics.fairnessIndex - fixedMetrics.fairnessIndex) * 100) / 100,
      },
    };

    setBenchmarkResult(comparison);
    setIsBenchmarking(false);
    setBenchmarkProgress(100);
    setActiveView('benchmark');
  };

  const sensorWorkingStates: Record<Direction, boolean> = {
    north: directionStates.north.sensorWorking,
    south: directionStates.south.sensorWorking,
    east: directionStates.east.sensorWorking,
    west: directionStates.west.sensorWorking,
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-sky-500 selection:text-white">
      <Navbar
        elapsedSeconds={metrics.elapsedTime}
        controlMode={config.controlMode}
        isRunning={isRunning}
        emergencyActive={metrics.emergencyActive}
        sensorFaultActive={metrics.sensorFaultActive}
        backendConnected={backendConnected}
        onOpenTheory={() => setTheoryModalOpen(true)}
        activeView={activeView}
        setActiveView={setActiveView}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-5">
        {/* VIEW 1: Live 4-Way Intersection Simulation & Control */}
        {activeView === 'simulation' && (
          <div className="space-y-5">
            <MetricsDashboard
              metrics={metrics}
              directionStates={directionStates}
              signals={signals}
              controlMode={config.controlMode}
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Column: 4-Way Intersection Canvas */}
              <div className="lg:col-span-7 flex flex-col items-center space-y-3">
                <IntersectionCanvas
                  vehicles={engine.vehicles}
                  directionStates={directionStates}
                  signals={signals}
                  emergencyActive={metrics.emergencyActive}
                  emergencyDirection={metrics.emergencyDirection}
                  onSpawnEmergency={(dir) => handleSpawnEmergency(dir, 'ambulance')}
                  selectedVehicle={selectedVehicle}
                  onSelectVehicle={setSelectedVehicle}
                />

                {selectedVehicle && (
                  <div className="w-full p-2.5 rounded-xl bg-slate-900/90 border border-sky-500/40 text-xs flex flex-wrap items-center justify-between gap-2 font-mono text-slate-300">
                    <div>
                      <span className="text-sky-400 font-bold uppercase">{selectedVehicle.type}</span>{' '}
                      [ID: {selectedVehicle.id}] • Approach: {selectedVehicle.origin.toUpperCase()} Lane{' '}
                      {selectedVehicle.lane + 1}
                    </div>
                    <div>
                      Speed:{' '}
                      <span className="text-emerald-400 font-bold">
                        {Math.round(selectedVehicle.speed * 0.55)} km/h
                      </span>{' '}
                      • Wait:{' '}
                      <span className="text-amber-400 font-bold">
                        {selectedVehicle.waitingTime.toFixed(1)}s
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Interactive Control Panel */}
              <div className="lg:col-span-5">
                <ControlPanel
                  config={config}
                  isRunning={isRunning}
                  onTogglePlayPause={handleTogglePlayPause}
                  onReset={handleReset}
                  onUpdateConfig={handleUpdateConfig}
                  onSpawnEmergency={(dir, type) => handleSpawnEmergency(dir, type)}
                  onToggleSensor={handleToggleSensor}
                  onManualPhaseSwitch={handleManualPhaseSwitch}
                  sensorWorkingStates={sensorWorkingStates}
                />
              </div>
            </div>

            {/* Real-Time Chart.js Analytics */}
            <div className="h-80">
              <AnalyticsCharts
                history={engine.timeSeriesHistory}
                directionStates={directionStates}
                elapsedTime={metrics.elapsedTime}
              />
            </div>
          </div>
        )}

        {/* VIEW 2: Fixed-Time vs. Adaptive Comparison Benchmark */}
        {activeView === 'benchmark' && (
          <div className="space-y-4">
            <ComparisonView
              currentMetrics={metrics}
              config={config}
              onRunAutomatedBenchmark={handleRunAutomatedBenchmark}
              isBenchmarking={isBenchmarking}
              benchmarkProgress={benchmarkProgress}
              benchmarkResult={benchmarkResult}
            />

            <div className="h-80">
              <AnalyticsCharts
                history={engine.timeSeriesHistory}
                directionStates={directionStates}
                elapsedTime={metrics.elapsedTime}
              />
            </div>
          </div>
        )}

        {/* VIEW 3: Historical Runs & Project Reports */}
        {activeView === 'reports' && (
          <HistoryAndReports
            historyRuns={historyRuns}
            onSaveCurrentRun={handleSaveCurrentRun}
            onClearHistory={handleClearHistory}
            currentMetrics={metrics}
            currentConfig={config}
          />
        )}
      </main>

      <AlgorithmTheoryModal
        isOpen={theoryModalOpen}
        onClose={() => setTheoryModalOpen(false)}
      />
    </div>
  );
}
