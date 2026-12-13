import React from 'react';
import {
    Direction,
    DirectionState,
    LivePerformanceMetrics,
    SignalColor,
} from '../types/traffic';
import {
    Clock,
    Car,
    AlertTriangle,
    Flame,
    Scale,
    RefreshCw,
    Gauge,
    Timer,
    CheckCircle2,
} from 'lucide-react';

interface MetricsDashboardProps {
    metrics: LivePerformanceMetrics;
    directionStates: Record<Direction, DirectionState>;
    signals: Record<Direction, SignalColor>;
    controlMode: 'adaptive' | 'fixed';
}

export const MetricsDashboard: React.FC<MetricsDashboardProps> = ({
                                                                      metrics,
                                                                      directionStates,
                                                                      signals,
                                                                      controlMode,
                                                                  }) => {
    const dirs: { key: Direction; name: string; tag: string; color: string }[] = [
        { key: 'north', name: 'Northbound', tag: 'NB', color: 'border-sky-500/30 text-sky-400' },
        { key: 'south', name: 'Southbound', tag: 'SB', color: 'border-emerald-500/30 text-emerald-400' },
        { key: 'east',  name: 'Eastbound',  tag: 'EB', color: 'border-amber-500/30 text-amber-400' },
        { key: 'west',  name: 'Westbound',  tag: 'WB', color: 'border-purple-500/30 text-purple-400' },
    ];

