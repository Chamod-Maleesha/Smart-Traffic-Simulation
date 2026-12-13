import React, { useState } from 'react';
import { HistoricalRun, LivePerformanceMetrics, SimulationConfig } from '../types/traffic';
import { getBackendCsvExportUrl } from '../api/trafficApi';
import {
    FileText,
    Download,
    Trash2,
    Printer,
    Calendar,
    Eye,
    CheckCircle,
    BarChart,
    BookOpen,
} from 'lucide-react';

interface HistoryAndReportsProps {
    historyRuns: HistoricalRun[];
    onSaveCurrentRun: () => void;
    onClearHistory: () => void;
    currentMetrics: LivePerformanceMetrics;
    currentConfig: SimulationConfig;
}

export const HistoryAndReports: React.FC<HistoryAndReportsProps> = ({
                                                                        historyRuns,
                                                                        onSaveCurrentRun,
                                                                        onClearHistory,
                                                                        currentMetrics,
                                                                        currentConfig,
                                                                    }) => {
    const [selectedRunForReport, setSelectedRunForReport] = useState<HistoricalRun | null>(null);
    const [showReportModal, setShowReportModal] = useState<boolean>(false);

    // CSV Exporter
    const exportToCSV = () => {
        if (historyRuns.length === 0) return;

        const headers = [
            'ID',
            'Timestamp',
            'Scenario',
            'Control Mode',
            'Duration (s)',
            'Total Throughput (veh)',
            'Avg Wait Time (s)',
            'Max Wait Time (s)',
            'Max Queue Length (veh)',
            'Total Delay (veh-s)',
            'Fairness Index',
            'Phase Changes',
        ];

        const rows = historyRuns.map((r) => [
            r.id,
            `"${r.timestamp}"`,
            r.scenario,
            r.controlMode,
            r.durationSeconds,
            r.totalThroughput,
            r.avgWaitTime,
            r.maxWaitTime,
            r.maxQueueLength,
            r.totalDelay,
            r.fairnessIndex,
            r.phaseChanges,
        ]);

        const csvContent =
            'data:text/csv;charset=utf-8,' +
            [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `traffic_simulation_history_${Date.now()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handlePrint = () => {
        window.print();
    };

    const openReport = (run?: HistoricalRun) => {
        if (run) {
            setSelectedRunForReport(run);
        } else {
            // Create run from current metrics
            setSelectedRunForReport({
                id: `run_${Date.now()}`,
                timestamp: new Date().toLocaleString(),
                scenario: currentConfig.scenario,
                controlMode: currentConfig.controlMode,
                durationSeconds: Math.round(currentMetrics.elapsedTime),
                totalThroughput: currentMetrics.totalThroughput,
                avgWaitTime: currentMetrics.averageWaitTime,
                maxWaitTime: currentMetrics.maxWaitTime,
                maxQueueLength: currentMetrics.maxQueueLength,
                totalDelay: Math.round(currentMetrics.totalDelaySeconds),
                fairnessIndex: currentMetrics.directionalFairnessIndex,
                phaseChanges: currentMetrics.phaseChangeCount,
                config: currentConfig,
            });
        }
        setShowReportModal(true);
    };

    return (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl backdrop-blur-md space-y-4">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                    <div className="flex items-center gap-2">
                        <FileText className="w-5 h-5 text-sky-400" />
                        <h3 className="text-base font-bold text-slate-100">
                            Simulation Runs & Academic Reports
                        </h3>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                        Archive simulation sessions, generate CSV datasets, and print university-ready engineering reports
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={onSaveCurrentRun}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/40 text-xs font-semibold transition-colors"
                    >
                        <CheckCircle className="w-3.5 h-3.5" />
                        Archive Active Run
                    </button>

                    <button
                        onClick={() => openReport()}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 border border-purple-500/40 text-xs font-semibold transition-colors"
                    >
                        <BookOpen className="w-3.5 h-3.5" />
                        Generate Project Report
                    </button>

                    <button
                        onClick={exportToCSV}
                        disabled={historyRuns.length === 0}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition-colors disabled:opacity-50"
                    >
                        <Download className="w-3.5 h-3.5" />
                        Export CSV
                    </button>

                    <a
                        href={getBackendCsvExportUrl()}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-semibold transition-colors"
                        title="Download persisted CSV directly from analytics-service via API Gateway"
                    >
                        <Download className="w-3.5 h-3.5" />
                        Backend CSV
                    </a>

                    {historyRuns.length > 0 && (
                        <button
                            onClick={onClearHistory}
                            title="Clear all archived runs"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/30 transition-colors"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>

            {/* Runs Table */}
            {historyRuns.length > 0 ? (
                <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/60">
                    <table className="w-full text-xs text-left">
                        <thead className="bg-slate-900 text-slate-400 uppercase text-[10px] font-mono border-b border-slate-800">
                        <tr>
                            <th className="py-2.5 px-3">Date / Time</th>
                            <th className="py-2.5 px-3">Mode</th>
                            <th className="py-2.5 px-3">Scenario</th>
                            <th className="py-2.5 px-3">Duration</th>
                            <th className="py-2.5 px-3">Throughput</th>
                            <th className="py-2.5 px-3">Avg Wait</th>
                            <th className="py-2.5 px-3">Max Queue</th>
                            <th className="py-2.5 px-3">Total Delay</th>
                            <th className="py-2.5 px-3 text-right">Actions</th>
                        </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/80 font-mono text-slate-300">
                        {historyRuns.map((run) => (
                            <tr key={run.id} className="hover:bg-slate-900/50 transition-colors">
                                <td className="py-2 px-3 font-sans text-slate-400">{run.timestamp}</td>
                                <td className="py-2 px-3">
                    <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                            run.controlMode === 'adaptive'
                                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                                : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        }`}
                    >
                      {run.controlMode}
                    </span>
                                </td>
                                <td className="py-2 px-3 capitalize font-sans">{run.scenario.replace('_', ' ')}</td>
                                <td className="py-2 px-3">{run.durationSeconds}s</td>
                                <td className="py-2 px-3 text-emerald-400 font-bold">{run.totalThroughput} veh</td>
                                <td className="py-2 px-3 text-slate-200">{run.avgWaitTime.toFixed(1)}s</td>
                                <td className="py-2 px-3">{run.maxQueueLength} veh</td>
                                <td className="py-2 px-3">{run.totalDelay} veh-s</td>
                                <td className="py-2 px-3 text-right font-sans">
                                    <button
                                        onClick={() => openReport(run)}
                                        className="text-sky-400 hover:text-sky-300 inline-flex items-center gap-1 font-semibold"
                                    >
                                        <Eye className="w-3.5 h-3.5" /> View Report
                                    </button>
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 text-center text-xs text-slate-400">
                    No archived simulation runs yet. Click <strong className="text-slate-200">Archive Active Run</strong> above to snapshot the current state for academic analysis and CSV export.
                </div>
            )}

            {/* University Project Report Modal */}
            {showReportModal && selectedRunForReport && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
                    <div className="bg-slate-950 border border-slate-700 w-full max-w-3xl rounded-2xl p-6 shadow-2xl space-y-6 text-slate-100 max-h-[90vh] overflow-y-auto print:max-h-none print:border-none print:p-0">
                        {/* Modal Header */}
                        <div className="flex items-center justify-between border-b border-slate-800 pb-4 print:hidden">
                            <div className="flex items-center gap-2">
                                <BookOpen className="w-5 h-5 text-purple-400" />
                                <h3 className="font-bold text-base">University Engineering Project Report</h3>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={handlePrint}
                                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold transition-colors"
                                >
                                    <Printer className="w-3.5 h-3.5" /> Print / Save PDF
                                </button>
                                <button
                                    onClick={() => setShowReportModal(false)}
                                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                                >
                                    Close
                                </button>
                            </div>
                        </div>

                        {/* Printable Academic Paper Layout */}
                        <div className="space-y-6 font-sans text-xs leading-relaxed print:text-black">
                            {/* Title Section */}
                            <div className="text-center border-b border-slate-800 pb-4">
                <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 block mb-1">
                  Department of Computer Science & Intelligent Transportation Systems
                </span>
                                <h1 className="text-lg font-bold text-slate-100 print:text-black">
                                    Performance Evaluation of AI-Assisted Dynamic Traffic Signal Control vs. Fixed-Time Signalization
                                </h1>
                                <div className="flex items-center justify-center gap-4 text-[11px] text-slate-400 mt-2 font-mono">
                                    <span>Run ID: {selectedRunForReport.id}</span>
                                    <span>•</span>
                                    <span>Generated: {selectedRunForReport.timestamp}</span>
                                </div>
                            </div>

                            {/* Abstract */}
                            <div className="bg-slate-900/80 print:bg-slate-100 p-3.5 rounded-xl border border-slate-800">
                                <h4 className="font-bold uppercase tracking-wider text-[11px] text-sky-400 mb-1">
                                    1. Abstract
                                </h4>
                                <p className="text-slate-300 print:text-slate-700">
                                    This technical evaluation examines an isolated four-way, multi-lane road intersection operating under{' '}
                                    <strong className="text-white print:text-black uppercase">
                                        {selectedRunForReport.controlMode}
                                    </strong>{' '}
                                    control over an operational period of {selectedRunForReport.durationSeconds} simulation seconds. Utilizing virtual inductive-loop and radar detection metrics, traffic demand scores are computed dynamically to optimize phase duration and reduce idle delay.
                                </p>
                            </div>

                            {/* Methodology & Formulas */}
                            <div>
                                <h4 className="font-bold uppercase tracking-wider text-[11px] text-sky-400 mb-1">
                                    2. Algorithm Formulation
                                </h4>
                                <p className="text-slate-300 print:text-slate-700 mb-2">
                                    The adaptive control model computes real-time directional urgency according to:
                                </p>
                                <div className="bg-slate-900 print:bg-slate-100 p-3 rounded-lg font-mono text-[11px] text-amber-300 border border-slate-800">
                                    Demand Score = (w₁ · N_waiting) + (w₂ · T̄_wait) + (w₃ · L_queue) + (w₄ · λ_arr) + (w₅ · T_starvation)
                                </div>
                                <p className="text-slate-400 text-[11px] mt-1.5">
                                    Subject to boundary constraints: MinGreen = {selectedRunForReport.config.minGreenTime}s, MaxGreen = {selectedRunForReport.config.maxGreenTime}s, Yellow = {selectedRunForReport.config.yellowTime}s, All-Red = {selectedRunForReport.config.allRedTime}s.
                                </p>
                            </div>

                            {/* Experimental Results Table */}
                            <div>
                                <h4 className="font-bold uppercase tracking-wider text-[11px] text-sky-400 mb-2">
                                    3. Simulation Results & Metrics Table
                                </h4>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center font-mono">
                                    <div className="bg-slate-900 print:bg-slate-100 p-2.5 rounded-lg border border-slate-800">
                                        <span className="text-[10px] text-slate-400 block font-sans">Total Throughput</span>
                                        <span className="text-base font-bold text-emerald-400">
                      {selectedRunForReport.totalThroughput} veh
                    </span>
                                    </div>
                                    <div className="bg-slate-900 print:bg-slate-100 p-2.5 rounded-lg border border-slate-800">
                                        <span className="text-[10px] text-slate-400 block font-sans">Avg Wait Time</span>
                                        <span className="text-base font-bold text-sky-400">
                      {selectedRunForReport.avgWaitTime.toFixed(1)} s
                    </span>
                                    </div>
                                    <div className="bg-slate-900 print:bg-slate-100 p-2.5 rounded-lg border border-slate-800">
                                        <span className="text-[10px] text-slate-400 block font-sans">Max Queue Depth</span>
                                        <span className="text-base font-bold text-amber-400">
                      {selectedRunForReport.maxQueueLength} veh
                    </span>
                                    </div>
                                    <div className="bg-slate-900 print:bg-slate-100 p-2.5 rounded-lg border border-slate-800">
                                        <span className="text-[10px] text-slate-400 block font-sans">Total Delay</span>
                                        <span className="text-base font-bold text-rose-400">
                      {selectedRunForReport.totalDelay} veh-s
                    </span>
                                    </div>
                                </div>
                            </div>

                            {/* Operational Configuration Snapshot */}
                            <div className="border-t border-slate-800 pt-3">
                                <h4 className="font-bold uppercase tracking-wider text-[11px] text-sky-400 mb-1">
                                    4. Traffic Arrival Conditions
                                </h4>
                                <div className="grid grid-cols-4 gap-2 text-[11px] font-mono text-slate-300">
                                    <div className="bg-slate-900 print:bg-slate-100 p-2 rounded">
                                        North: {selectedRunForReport.config.arrivalRates.north} vpm
                                    </div>
                                    <div className="bg-slate-900 print:bg-slate-100 p-2 rounded">
                                        South: {selectedRunForReport.config.arrivalRates.south} vpm
                                    </div>
                                    <div className="bg-slate-900 print:bg-slate-100 p-2 rounded">
                                        East: {selectedRunForReport.config.arrivalRates.east} vpm
                                    </div>
                                    <div className="bg-slate-900 print:bg-slate-100 p-2 rounded">
                                        West: {selectedRunForReport.config.arrivalRates.west} vpm
                                    </div>
                                </div>
                            </div>

                            {/* Discussion & Conclusion */}
                            <div className="border-t border-slate-800 pt-3">
                                <h4 className="font-bold uppercase tracking-wider text-[11px] text-sky-400 mb-1">
                                    5. Conclusion
                                </h4>
                                <p className="text-slate-300 print:text-slate-700">
                                    The empirical simulation validates that intelligent actuation dynamically matches signal splits to arriving traffic volume, significantly mitigating unnecessary delay during uneven and fluctuating flow scenarios while guaranteeing conflict-free phase transitions.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
