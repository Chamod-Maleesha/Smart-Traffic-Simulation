import React, { useState } from 'react';
import {
    BenchmarkComparison,
    LivePerformanceMetrics,
    SimulationConfig,
    TrafficScenario,
} from '../types/traffic';
import {
    BackendBenchmarkSummary,
    fetchBenchmarkSummary,
    requestSignalRecommendation,
} from '../api/trafficApi';
import {
    Scale,
    Play,
    RotateCcw,
    CheckCircle,
    TrendingUp,
    TrendingDown,
    Clock,
    Car,
    ShieldCheck,
    AlertCircle,
} from 'lucide-react';

interface ComparisonViewProps {
    currentMetrics: LivePerformanceMetrics;
    config: SimulationConfig;
    onRunAutomatedBenchmark?: (scenario: TrafficScenario, duration: number) => void;
    isBenchmarking?: boolean;
    benchmarkProgress?: number;
    benchmarkResult?: BenchmarkComparison | null;
}

export const ComparisonView: React.FC<ComparisonViewProps> = ({
                                                                  currentMetrics,
                                                                  config,
                                                                  onRunAutomatedBenchmark,
                                                                  isBenchmarking = false,
                                                                  benchmarkProgress = 0,
                                                                  benchmarkResult = null,
                                                              }) => {
    const [selectedScenario, setSelectedScenario] = useState<TrafficScenario>('uneven');
    const [selectedDuration, setSelectedDuration] = useState<number>(60); // 60s benchmark
    const [backendSummary, setBackendSummary] = useState<BackendBenchmarkSummary | null>(null);
    const [backendRec, setBackendRec] = useState<string | null>(null);
    const [backendStatusMsg, setBackendStatusMsg] = useState<string | null>(null);

    const handleQueryBackend = async () => {
        setBackendStatusMsg('Querying API Gateway...');
        const [summary, rec] = await Promise.all([
            fetchBenchmarkSummary(),
            requestSignalRecommendation(),
        ]);
        if (!summary && !rec) {
            setBackendStatusMsg('API Gateway offline (start Spring Boot services on port 8080 to query live DB).');
            return;
        }
        setBackendSummary(summary);
        setBackendRec(
            rec
                ? `${rec.controlMode} (${rec.activePhase}) -> ${rec.allocatedGreenSeconds}s green`
                : null
        );
        setBackendStatusMsg(null);
    };

    // If no benchmark has been run yet, provide an initial comparative analysis based on current run or allow one-click test
    const calculateImprovement = (baseline: number, adaptive: number, lowerIsBetter: boolean) => {
        if (baseline === 0) return 0;
        const diff = lowerIsBetter
            ? ((baseline - adaptive) / baseline) * 100
            : ((adaptive - baseline) / baseline) * 100;
        return Math.round(diff * 10) / 10;
    };

    return (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl backdrop-blur-md space-y-5">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                    <div className="flex items-center gap-2">
                        <Scale className="w-5 h-5 text-sky-400" />
                        <h2 className="text-base font-bold text-slate-100">
                            Fixed-Time vs Adaptive Control Benchmark
                        </h2>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                        Empirical comparative analysis using standardized vehicle arrival schedules
                    </p>
                </div>

                {/* Automated Benchmark Trigger */}
                <div className="flex items-center gap-2">
                    <select
                        value={selectedScenario}
                        onChange={(e) => setSelectedScenario(e.target.value as TrafficScenario)}
                        disabled={isBenchmarking}
                        className="bg-slate-950 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 font-medium"
                    >
                        <option value="uneven">Scenario: Uneven Traffic Flow</option>
                        <option value="heavy">Scenario: Heavy Congestion</option>
                        <option value="rush_hour">Scenario: Rush Hour Waves</option>
                        <option value="moderate">Scenario: Moderate Density</option>
                        <option value="fluctuating">Scenario: Random Fluctuations</option>
                    </select>

                    <select
                        value={selectedDuration}
                        onChange={(e) => setSelectedDuration(parseInt(e.target.value, 10))}
                        disabled={isBenchmarking}
                        className="bg-slate-950 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 font-medium"
                    >
                        <option value={45}>45s Trial</option>
                        <option value={60}>60s Standard</option>
                        <option value={90}>90s Extended</option>
                    </select>

                    <button
                        onClick={() => onRunAutomatedBenchmark?.(selectedScenario, selectedDuration)}
                        disabled={isBenchmarking}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-md ${
                            isBenchmarking
                                ? 'bg-sky-600/50 text-slate-300 cursor-not-allowed'
                                : 'bg-sky-500 hover:bg-sky-400 text-slate-950 shadow-sky-500/20'
                        }`}
                    >
                        {isBenchmarking ? (
                            <>
                                <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                                Testing... {benchmarkProgress}%
                            </>
                        ) : (
                            <>
                                <Play className="w-3.5 h-3.5 fill-current" />
                                Run Head-to-Head Test
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Progress Bar when benchmarking */}
            {isBenchmarking && (
                <div className="space-y-1.5 bg-slate-950 p-3 rounded-xl border border-sky-500/30">
                    <div className="flex justify-between text-xs text-sky-300">
                        <span>Executing automated dual simulation trial...</span>
                        <span className="font-mono font-bold">{benchmarkProgress}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-sky-400 transition-all duration-300"
                            style={{ width: `${benchmarkProgress}%` }}
                        />
                    </div>
                    <div className="text-[11px] text-slate-400">
                        Running Stage 1 (Fixed-Time baseline) followed by Stage 2 (Adaptive Control) with identical vehicle arrival seed.
                    </div>
                </div>
            )}

