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
        if (activeTab !== 'queues' || !queueChartRef.current) return;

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
        if (activeTab !== 'wait_time' || !waitChartRef.current) return;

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

