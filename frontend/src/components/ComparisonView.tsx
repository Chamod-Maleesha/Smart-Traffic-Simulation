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
        const alloc = rec?.intersectionAllocation;
        setBackendRec(
            rec
                ? rec.forwardedToIntersection && alloc?.controlMode && alloc?.activePhase && alloc?.allocatedGreenSeconds != null
                    ? `${alloc.controlMode} (${alloc.activePhase}) -> ${alloc.allocatedGreenSeconds}s green`
                    : `${rec.recommendedPhase} (N/S ${rec.northSouthDemand}% vs E/W ${rec.eastWestDemand}%)`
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

            {/* Benchmark Results Display */}
            {benchmarkResult ? (
                <div className="space-y-4">
                    {/* Summary Verdict Banner */}
                    {(() => {
                        const adaptiveWins =
                            benchmarkResult.improvements.avgWaitTime > 0 &&
                            benchmarkResult.improvements.totalDelay >= 0;
                        return (
                    <div
                        className={`p-4 rounded-xl flex items-start gap-3 border ${
                            adaptiveWins
                                ? 'bg-emerald-950/30 border-emerald-500/40'
                                : 'bg-amber-950/30 border-amber-500/40'
                        }`}
                    >
                        <CheckCircle
                            className={`w-5 h-5 mt-0.5 shrink-0 ${
                                adaptiveWins ? 'text-emerald-400' : 'text-amber-400'
                            }`}
                        />
                        <div>
                            <h4
                                className={`text-sm font-bold ${
                                    adaptiveWins ? 'text-emerald-300' : 'text-amber-300'
                                }`}
                            >
                                {adaptiveWins
                                    ? 'Performance Evaluation Verdict: Adaptive Control Outperforms Baseline'
                                    : 'Performance Evaluation Verdict: Fixed-Time Baseline Outperformed Adaptive Control'}
                            </h4>
                            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                                Under the <strong className="text-white capitalize">{benchmarkResult.scenario.replace('_', ' ')}</strong> scenario,
                                the dynamic adaptive algorithm changed average waiting time by{' '}
                                <strong className="text-emerald-400 font-mono">
                                    {benchmarkResult.improvements.avgWaitTime}%
                                </strong>{' '}
                                and total vehicle delay by{' '}
                                <strong className="text-emerald-400 font-mono">
                                    {benchmarkResult.improvements.totalDelay}%
                                </strong>
                                , with a throughput change of{' '}
                                <strong className="text-emerald-400 font-mono">
                                    {benchmarkResult.improvements.totalThroughput >= 0 ? '+' : ''}
                                    {benchmarkResult.improvements.totalThroughput}%
                                </strong>
                                .
                            </p>
                        </div>
                    </div>
                        );
                    })()}

                    {/* Detailed Metric Comparison Table */}
                    <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/60">
                        <table className="w-full text-xs text-left">
                            <thead className="bg-slate-900 text-slate-400 uppercase text-[10px] font-mono border-b border-slate-800">
                            <tr>
                                <th className="py-2.5 px-4">Performance Indicator</th>
                                <th className="py-2.5 px-4 text-amber-400">Fixed-Time Mode (Baseline)</th>
                                <th className="py-2.5 px-4 text-sky-400">Adaptive Control Mode</th>
                                <th className="py-2.5 px-4">Improvement / Delta</th>
                                <th className="py-2.5 px-4">Engineering Impact</th>
                            </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/80 font-mono">
                            {/* 1. Avg Wait Time */}
                            <tr>
                                <td className="py-2.5 px-4 font-sans font-semibold text-slate-200">
                                    Average Waiting Time
                                </td>
                                <td className="py-2.5 px-4 text-slate-300">
                                    {benchmarkResult.fixedMetrics.avgWaitTime.toFixed(1)}s
                                </td>
                                <td className="py-2.5 px-4 text-sky-300 font-bold">
                                    {benchmarkResult.adaptiveMetrics.avgWaitTime.toFixed(1)}s
                                </td>
                                <td className="py-2.5 px-4">
                    <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-bold ${
                            benchmarkResult.improvements.avgWaitTime >= 0
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : 'bg-rose-500/20 text-rose-400'
                        }`}
                    >
                      {benchmarkResult.improvements.avgWaitTime >= 0 ? (
                          <TrendingDown className="w-3 h-3" />
                      ) : (
                          <TrendingUp className="w-3 h-3" />
                      )}
                        {benchmarkResult.improvements.avgWaitTime >= 0 ? '-' : '+'}
                        {Math.abs(benchmarkResult.improvements.avgWaitTime)}%
                    </span>
                                </td>
                                <td className="py-2.5 px-4 font-sans text-slate-400">
                                    Lower driver delay & idling
                                </td>
                            </tr>

                            {/* 2. Total Vehicle Delay */}
                            <tr>
                                <td className="py-2.5 px-4 font-sans font-semibold text-slate-200">
                                    Total Accumulated Delay
                                </td>
                                <td className="py-2.5 px-4 text-slate-300">
                                    {Math.round(benchmarkResult.fixedMetrics.totalDelay)} veh-s
                                </td>
                                <td className="py-2.5 px-4 text-sky-300 font-bold">
                                    {Math.round(benchmarkResult.adaptiveMetrics.totalDelay)} veh-s
                                </td>
                                <td className="py-2.5 px-4">
                    <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-bold ${
                            benchmarkResult.improvements.totalDelay >= 0
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : 'bg-rose-500/20 text-rose-400'
                        }`}
                    >
                      {benchmarkResult.improvements.totalDelay >= 0 ? '-' : '+'}
                        {Math.abs(benchmarkResult.improvements.totalDelay)}%
                    </span>
                                </td>
                                <td className="py-2.5 px-4 font-sans text-slate-400">
                                    Substantial reduction in intersection bottleneck
                                </td>
                            </tr>

                            {/* 3. Total Throughput */}
                            <tr>
                                <td className="py-2.5 px-4 font-sans font-semibold text-slate-200">
                                    Vehicles Served (Throughput)
                                </td>
                                <td className="py-2.5 px-4 text-slate-300">
                                    {benchmarkResult.fixedMetrics.totalThroughput} veh
                                </td>
                                <td className="py-2.5 px-4 text-emerald-400 font-bold">
                                    {benchmarkResult.adaptiveMetrics.totalThroughput} veh
                                </td>
                                <td className="py-2.5 px-4">
                    <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-bold ${
                            benchmarkResult.improvements.totalThroughput >= 0
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : 'bg-rose-500/20 text-rose-400'
                        }`}
                    >
                      <TrendingUp className="w-3 h-3" />
                      {benchmarkResult.improvements.totalThroughput >= 0 ? '+' : ''}
                      {benchmarkResult.improvements.totalThroughput}%
                    </span>
                                </td>
                                <td className="py-2.5 px-4 font-sans text-slate-400">
                                    Higher intersection operational capacity
                                </td>
                            </tr>

                            {/* 4. Peak Queue Length */}
                            <tr>
                                <td className="py-2.5 px-4 font-sans font-semibold text-slate-200">
                                    Maximum Peak Queue
                                </td>
                                <td className="py-2.5 px-4 text-slate-300">
                                    {benchmarkResult.fixedMetrics.maxQueueLength} vehicles
                                </td>
                                <td className="py-2.5 px-4 text-sky-300 font-bold">
                                    {benchmarkResult.adaptiveMetrics.maxQueueLength} vehicles
                                </td>
                                <td className="py-2.5 px-4">
                    <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-bold ${
                            benchmarkResult.improvements.maxQueueLength >= 0
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : 'bg-rose-500/20 text-rose-400'
                        }`}
                    >
                      {benchmarkResult.improvements.maxQueueLength >= 0 ? '-' : '+'}
                        {Math.abs(benchmarkResult.improvements.maxQueueLength)}%
                    </span>
                                </td>
                                <td className="py-2.5 px-4 font-sans text-slate-400">
                                    Prevents queue spillback into adjacent blocks
                                </td>
                            </tr>

                            {/* 5. Directional Fairness */}
                            <tr>
                                <td className="py-2.5 px-4 font-sans font-semibold text-slate-200">
                                    Directional Fairness (Jain's)
                                </td>
                                <td className="py-2.5 px-4 text-slate-300">
                                    {benchmarkResult.fixedMetrics.fairnessIndex.toFixed(2)}
                                </td>
                                <td className="py-2.5 px-4 text-sky-300 font-bold">
                                    {benchmarkResult.adaptiveMetrics.fairnessIndex.toFixed(2)}
                                </td>
                                <td className="py-2.5 px-4">
                    <span className="text-slate-300">
                      {(benchmarkResult.adaptiveMetrics.fairnessIndex - benchmarkResult.fixedMetrics.fairnessIndex >= 0 ? '+' : '') +
                          (benchmarkResult.adaptiveMetrics.fairnessIndex - benchmarkResult.fixedMetrics.fairnessIndex).toFixed(2)}
                    </span>
                                </td>
                                <td className="py-2.5 px-4 font-sans text-slate-400">
                                    Anti-starvation weight enforces equitable service
                                </td>
                            </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                /* Empty / Initial state prompting user to run benchmark */
                <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-6 text-center space-y-3">
                    <div className="w-12 h-12 rounded-full bg-sky-500/10 text-sky-400 mx-auto flex items-center justify-center border border-sky-500/20">
                        <Scale className="w-6 h-6" />
                    </div>
                    <div>
                        <h4 className="text-sm font-bold text-slate-200">
                            Run Head-to-Head Comparative Benchmark
                        </h4>
                        <p className="text-xs text-slate-400 max-w-lg mx-auto mt-1 leading-relaxed">
                            To produce an academically rigorous comparison, click the button above. The system will simulate the exact same vehicle arrival distribution under Fixed-Time Control and Adaptive Control, calculating exact delta percentages for delay, throughput, and queue depth.
                        </p>
                    </div>
                    <button
                        onClick={() => onRunAutomatedBenchmark?.(selectedScenario, selectedDuration)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs shadow-lg shadow-sky-500/20 transition-all"
                    >
                        <Play className="w-4 h-4 fill-current" />
                        Launch Benchmark Trial ({selectedDuration}s)
                    </button>
                </div>
            )}

            {/* Spring Boot Microservices Live Query Bar */}
            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                    <div className="font-semibold text-slate-200 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-sky-400" />
                        Spring Boot Microservices Live Verification (via API Gateway :8080)
                    </div>
                    {backendStatusMsg && (
                        <div className="text-[11px] text-amber-400 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5" /> {backendStatusMsg}
                        </div>
                    )}
                    {backendSummary && (
                        <div className="text-[11px] text-slate-300 font-mono">
                            DB Runs ({backendSummary.intersectionName}): Fixed={backendSummary.fixedRunCount} ({backendSummary.fixedAvgWaitSeconds}s avg) | Adaptive={backendSummary.adaptiveRunCount} ({backendSummary.adaptiveAvgWaitSeconds}s avg) | Wait Δ={backendSummary.waitReductionPercent}%
                        </div>
                    )}
                    {backendRec && (
                        <div className="text-[11px] text-emerald-400 font-mono">
                            Live Signal Recommendation (telemetry → intersection): {backendRec}
                        </div>
                    )}
                </div>
                <button
                    onClick={handleQueryBackend}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 border border-sky-500/30 font-semibold transition-colors"
                >
                    Query Backend Services
                </button>
            </div>
        </div>
    );
};
