import React, { useEffect, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import { Direction, DirectionState, TimeSeriesPoint } from '../types/traffic';
import { BarChart3, LineChart, PieChart, Activity } from 'lucide-react';

interface AnalyticsChartsProps {
    history: TimeSeriesPoint[];
    directionStates: Record<Direction, DirectionState>;
    elapsedTime: number;
}

export const AnalyticsCharts: React.FC<AnalyticsChartsProps> = ({
                                                                    history,
                                                                    directionStates,
                                                                    elapsedTime,
                                                                }) => {
    const [activeTab, setActiveTab] = useState<'queues' | 'wait_time' | 'density_throughput' | 'green_dist'>('queues');

    const queueChartRef = useRef<HTMLCanvasElement | null>(null);
    const waitChartRef = useRef<HTMLCanvasElement | null>(null);
    const barChartRef = useRef<HTMLCanvasElement | null>(null);
    const pieChartRef = useRef<HTMLCanvasElement | null>(null);

    const queueInstance = useRef<Chart | null>(null);
    const waitInstance = useRef<Chart | null>(null);
    const barInstance = useRef<Chart | null>(null);
    const pieInstance = useRef<Chart | null>(null);

    // Take recent window (last 30 samples)
    const windowed = history.slice(-30);
    const labels = windowed.map((h) => `${h.time}s`);

    // Update Queue Chart
    useEffect(() => {
        if (activeTab !== 'queues') {
            queueInstance.current?.destroy();
            queueInstance.current = null;
            return;
        }
        if (!queueChartRef.current) return;

        if (!queueInstance.current) {
            queueInstance.current = new Chart(queueChartRef.current, {
                type: 'line',
                data: {
                    labels,
                    datasets: [
                        {
                            label: 'North Queue',
                            data: windowed.map((h) => h.queueNorth),
                            borderColor: '#38bdf8',
                            backgroundColor: 'rgba(56, 189, 248, 0.1)',
                            borderWidth: 2,
                            tension: 0.3,
                            pointRadius: 0,
                        },
                        {
                            label: 'South Queue',
                            data: windowed.map((h) => h.queueSouth),
                            borderColor: '#10b981',
                            backgroundColor: 'rgba(16, 185, 129, 0.1)',
                            borderWidth: 2,
                            tension: 0.3,
                            pointRadius: 0,
                        },
                        {
                            label: 'East Queue',
                            data: windowed.map((h) => h.queueEast),
                            borderColor: '#f59e0b',
                            backgroundColor: 'rgba(245, 158, 11, 0.1)',
                            borderWidth: 2,
                            tension: 0.3,
                            pointRadius: 0,
                        },
                        {
                            label: 'West Queue',
                            data: windowed.map((h) => h.queueWest),
                            borderColor: '#a855f7',
                            backgroundColor: 'rgba(168, 85, 247, 0.1)',
                            borderWidth: 2,
                            tension: 0.3,
                            pointRadius: 0,
                        },
                    ],
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    animation: false,
                    scales: {
                        x: {
                            grid: { color: 'rgba(51, 65, 85, 0.3)' },
                            ticks: { color: '#94a3b8', maxTicksLimit: 6 },
                        },
                        y: {
                            grid: { color: 'rgba(51, 65, 85, 0.3)' },
                            ticks: { color: '#94a3b8' },
                            title: { display: true, text: 'Waiting Vehicles', color: '#64748b' },
                            beginAtZero: true,
                        },
                    },
                    plugins: {
                        legend: {
                            labels: { color: '#cbd5e1', font: { size: 11 }, boxWidth: 12 },
                        },
                    },
                },
            });
        } else {
            queueInstance.current.data.labels = labels;
            queueInstance.current.data.datasets[0].data = windowed.map((h) => h.queueNorth);
            queueInstance.current.data.datasets[1].data = windowed.map((h) => h.queueSouth);
            queueInstance.current.data.datasets[2].data = windowed.map((h) => h.queueEast);
            queueInstance.current.data.datasets[3].data = windowed.map((h) => h.queueWest);
            queueInstance.current.update('none');
        }
    }, [activeTab, windowed, labels]);

    // Update Wait Time Chart
    useEffect(() => {
        if (activeTab !== 'wait_time') {
            waitInstance.current?.destroy();
            waitInstance.current = null;
            return;
        }
        if (!waitChartRef.current) return;

        if (!waitInstance.current) {
            waitInstance.current = new Chart(waitChartRef.current, {
                type: 'line',
                data: {
                    labels,
                    datasets: [
                        {
                            label: 'Average Wait Time (s)',
                            data: windowed.map((h) => h.avgWaitTime),
                            borderColor: '#f43f5e',
                            backgroundColor: 'rgba(244, 63, 94, 0.15)',
                            borderWidth: 2.5,
                            tension: 0.3,
                            fill: true,
                            pointRadius: 0,
                        },
                    ],
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    animation: false,
                    scales: {
                        x: {
                            grid: { color: 'rgba(51, 65, 85, 0.3)' },
                            ticks: { color: '#94a3b8', maxTicksLimit: 6 },
                        },
                        y: {
                            grid: { color: 'rgba(51, 65, 85, 0.3)' },
                            ticks: { color: '#94a3b8' },
                            title: { display: true, text: 'Seconds', color: '#64748b' },
                            beginAtZero: true,
                        },
                    },
                    plugins: {
                        legend: {
                            labels: { color: '#cbd5e1', font: { size: 11 }, boxWidth: 12 },
                        },
                    },
                },
            });
        } else {
            waitInstance.current.data.labels = labels;
            waitInstance.current.data.datasets[0].data = windowed.map((h) => h.avgWaitTime);
            waitInstance.current.update('none');
        }
    }, [activeTab, windowed, labels]);

    // Update Density & Throughput Bar Chart
    useEffect(() => {
        if (activeTab !== 'density_throughput') {
            barInstance.current?.destroy();
            barInstance.current = null;
            return;
        }
        if (!barChartRef.current) return;

        const dirs: Direction[] = ['north', 'south', 'east', 'west'];
        const densities = dirs.map((d) => directionStates[d].estimatedDensity);
        const passed = dirs.map((d) => directionStates[d].totalPassedVehicles);

        if (!barInstance.current) {
            barInstance.current = new Chart(barChartRef.current, {
                type: 'bar',
                data: {
                    labels: ['North', 'South', 'East', 'West'],
                    datasets: [
                        {
                            label: 'Density (%)',
                            data: densities,
                            backgroundColor: 'rgba(56, 189, 248, 0.7)',
                            borderRadius: 4,
                        },
                        {
                            label: 'Total Served (Throughput)',
                            data: passed,
                            backgroundColor: 'rgba(16, 185, 129, 0.7)',
                            borderRadius: 4,
                        },
                    ],
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    animation: false,
                    scales: {
                        x: {
                            grid: { display: false },
                            ticks: { color: '#cbd5e1' },
                        },
                        y: {
                            grid: { color: 'rgba(51, 65, 85, 0.3)' },
                            ticks: { color: '#94a3b8' },
                            beginAtZero: true,
                        },
                    },
                    plugins: {
                        legend: {
                            labels: { color: '#cbd5e1', font: { size: 11 }, boxWidth: 12 },
                        },
                    },
                },
            });
        } else {
            barInstance.current.data.datasets[0].data = densities;
            barInstance.current.data.datasets[1].data = passed;
            barInstance.current.update('none');
        }
    }, [activeTab, directionStates]);

    // Update Green Allocation Pie Chart
    useEffect(() => {
        if (activeTab !== 'green_dist') {
            pieInstance.current?.destroy();
            pieInstance.current = null;
            return;
        }
        if (!pieChartRef.current) return;

        const dirs: Direction[] = ['north', 'south', 'east', 'west'];
        const demandScores = dirs.map((d) => Math.max(1, directionStates[d].demandScore));

        if (!pieInstance.current) {
            pieInstance.current = new Chart(pieChartRef.current, {
                type: 'doughnut',
                data: {
                    labels: ['North Approach', 'South Approach', 'East Approach', 'West Approach'],
                    datasets: [
                        {
                            data: demandScores,
                            backgroundColor: [
                                '#38bdf8', // north cyan
                                '#10b981', // south emerald
                                '#f59e0b', // east amber
                                '#a855f7', // west purple
                            ],
                            borderColor: '#0f172a',
                            borderWidth: 2,
                        },
                    ],
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    animation: false,
                    plugins: {
                        legend: {
                            position: 'right',
                            labels: { color: '#cbd5e1', font: { size: 11 }, boxWidth: 12 },
                        },
                    },
                },
            });
        } else {
            pieInstance.current.data.datasets[0].data = demandScores;
            pieInstance.current.update('none');
        }
    }, [activeTab, directionStates]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            queueInstance.current?.destroy();
            waitInstance.current?.destroy();
            barInstance.current?.destroy();
            pieInstance.current?.destroy();
            queueInstance.current = null;
            waitInstance.current = null;
            barInstance.current = null;
            pieInstance.current = null;
        };
    }, []);

    return (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-xl backdrop-blur-md flex flex-col h-full">
            {/* Header & Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3 mb-3">
                <div className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-sky-400" />
                    <h3 className="font-semibold text-slate-100 text-sm tracking-wide">
                        Real-Time Traffic Analytics
                    </h3>
                    <span className="text-xs font-mono text-slate-500">({Math.round(elapsedTime)}s elapsed)</span>
                </div>

                {/* Tab Buttons */}
                <div className="flex items-center bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
                    <button
                        onClick={() => setActiveTab('queues')}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors ${
                            activeTab === 'queues'
                                ? 'bg-sky-500/20 text-sky-300 font-medium border border-sky-500/30'
                                : 'text-slate-400 hover:text-slate-200'
                        }`}
                    >
                        <LineChart className="w-3.5 h-3.5" />
                        Queue Lengths
                    </button>

                    <button
                        onClick={() => setActiveTab('wait_time')}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors ${
                            activeTab === 'wait_time'
                                ? 'bg-rose-500/20 text-rose-300 font-medium border border-rose-500/30'
                                : 'text-slate-400 hover:text-slate-200'
                        }`}
                    >
                        <Activity className="w-3.5 h-3.5" />
                        Wait Times
                    </button>

                    <button
                        onClick={() => setActiveTab('density_throughput')}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors ${
                            activeTab === 'density_throughput'
                                ? 'bg-emerald-500/20 text-emerald-300 font-medium border border-emerald-500/30'
                                : 'text-slate-400 hover:text-slate-200'
                        }`}
                    >
                        <BarChart3 className="w-3.5 h-3.5" />
                        Throughput & Density
                    </button>

                    <button
                        onClick={() => setActiveTab('green_dist')}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors ${
                            activeTab === 'green_dist'
                                ? 'bg-amber-500/20 text-amber-300 font-medium border border-amber-500/30'
                                : 'text-slate-400 hover:text-slate-200'
                        }`}
                    >
                        <PieChart className="w-3.5 h-3.5" />
                        Demand Allocation
                    </button>
                </div>
            </div>

            {/* Chart Canvas Containers */}
            <div className="relative flex-1 min-h-[220px]">
                {activeTab === 'queues' && (
                    <div className="w-full h-full">
                        <canvas ref={queueChartRef} />
                    </div>
                )}

                {activeTab === 'wait_time' && (
                    <div className="w-full h-full">
                        <canvas ref={waitChartRef} />
                    </div>
                )}

                {activeTab === 'density_throughput' && (
                    <div className="w-full h-full">
                        <canvas ref={barChartRef} />
                    </div>
                )}

                {activeTab === 'green_dist' && (
                    <div className="w-full h-full flex items-center justify-center p-2">
                        <canvas ref={pieChartRef} />
                    </div>
                )}
            </div>

            {/* Chart footer info */}
            <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                <span>Sampling: 1.0Hz continuous real-time vector</span>
                <span className="font-mono text-slate-500">Live Chart.js Engine</span>
            </div>
        </div>
    );
};
