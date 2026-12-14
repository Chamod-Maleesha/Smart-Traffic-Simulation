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

    return (
        <div className="space-y-3">
            {/* Primary KPI Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-slate-900/90 border border-slate-800 p-3 rounded-xl backdrop-blur-sm">
                    <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-rose-400" />
              Avg Wait Time
            </span>
                        <span className="text-[10px] text-slate-500 font-mono">Sec/veh</span>
                    </div>
                    <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold font-mono text-slate-100">
              {metrics.averageWaitTime.toFixed(1)}s
            </span>
                        <span className="text-[11px] text-slate-400">
              (max {metrics.maxWaitTime.toFixed(0)}s)
            </span>
                    </div>
                </div>

                <div className="bg-slate-900/90 border border-slate-800 p-3 rounded-xl backdrop-blur-sm">
                    <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span className="flex items-center gap-1">
              <Car className="w-3.5 h-3.5 text-emerald-400" />
              Total Throughput
            </span>
                        <span className="text-[10px] text-emerald-400 font-mono">
              {metrics.throughputPerMinute} vpm
            </span>
                    </div>
                    <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold font-mono text-emerald-400">
              {metrics.totalThroughput}
            </span>
                        <span className="text-[11px] text-slate-400">
              / {metrics.totalVehiclesGenerated} gen
            </span>
                    </div>
                </div>

                <div className="bg-slate-900/90 border border-slate-800 p-3 rounded-xl backdrop-blur-sm">
                    <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span className="flex items-center gap-1">
              <Gauge className="w-3.5 h-3.5 text-amber-400" />
              Queue Length
            </span>
                        <span className="text-[10px] text-slate-500 font-mono">Vehicles</span>
                    </div>
                    <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold font-mono text-slate-100">
              {metrics.averageQueueLength.toFixed(1)}
            </span>
                        <span className="text-[11px] text-slate-400">
              (peak {metrics.maxQueueLength})
            </span>
                    </div>
                </div>

                <div className="bg-slate-900/90 border border-slate-800 p-3 rounded-xl backdrop-blur-sm">
                    <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span className="flex items-center gap-1">
              <Scale className="w-3.5 h-3.5 text-sky-400" />
              Fairness Index
            </span>
                        <span className="text-[10px] text-slate-500 font-mono">Jain's 0-1</span>
                    </div>
                    <div className="flex items-baseline gap-1">
            <span className="text-xl font-bold font-mono text-sky-400">
              {metrics.directionalFairnessIndex.toFixed(2)}
            </span>
                        <span className="text-[11px] text-slate-400">
              ({metrics.phaseChangeCount} cycles)
            </span>
                    </div>
                </div>
            </div>

            {/* Directional Real-Time Status Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                {dirs.map(({ key, name, tag, color }) => {
                    const state = directionStates[key];
                    const signalColor = signals[key];

                    const signalBadgeBg =
                        signalColor === 'green'
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : signalColor === 'yellow'
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                : 'bg-rose-500/20 text-rose-300 border-rose-500/40';

                    return (
                        <div
                            key={key}
                            className={`bg-slate-900/80 border rounded-xl p-3 relative overflow-hidden backdrop-blur-sm ${
                                signalColor === 'green' ? 'border-emerald-500/40' : 'border-slate-800'
                            }`}
                        >
                            {/* Header */}
                            <div className="flex items-center justify-between mb-2">
                <span className={`text-xs font-bold font-mono px-1.5 py-0.5 rounded border ${color}`}>
                  {tag}
                </span>
                                <span
                                    className={`text-[10px] font-bold font-mono uppercase px-2 py-0.5 rounded-full border ${signalBadgeBg}`}
                                >
                  ● {signalColor} ({Math.ceil(state.targetPhaseDuration)}s)
                </span>
                            </div>

                            {/* Data Rows */}
                            <div className="space-y-1 text-xs">
                                <div className="flex justify-between items-center text-slate-300">
                                    <span className="text-slate-400">Waiting / Queue:</span>
                                    <span className="font-mono font-semibold">
                    {state.waitingVehiclesCount} veh ({state.queueLengthMeters}m)
                  </span>
                                </div>

                                <div className="flex justify-between items-center text-slate-300">
                                    <span className="text-slate-400">Approach Density:</span>
                                    <div className="flex items-center gap-1.5 font-mono">
                                        <div className="w-12 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-sky-400 rounded-full"
                                                style={{ width: `${state.estimatedDensity}%` }}
                                            />
                                        </div>
                                        <span>{state.estimatedDensity}%</span>
                                    </div>
                                </div>

                                <div className="flex justify-between items-center text-slate-300">
                                    <span className="text-slate-400">Demand Score:</span>
                                    <span className="font-mono font-bold text-amber-400">
                    {state.demandScore.toFixed(1)}
                  </span>
                                </div>

                                <div className="flex justify-between items-center text-slate-300 pt-1 border-t border-slate-800/80 text-[11px]">
                                    <span className="text-slate-400">Sensor Status:</span>
                                    {state.sensorWorking ? (
                                        <span className="text-emerald-400 flex items-center gap-0.5 font-mono">
                      <CheckCircle2 className="w-3 h-3" /> OK ({state.sensorDetectedCount})
                    </span>
                                    ) : (
                                        <span className="text-rose-400 flex items-center gap-0.5 font-mono">
                      <AlertTriangle className="w-3 h-3" /> FAULT
                    </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Auxiliary Operational Metrics Bar */}
            <div className="bg-slate-900/60 border border-slate-800 px-3.5 py-2 rounded-xl flex flex-wrap items-center justify-between text-xs text-slate-400 gap-2">
                <div className="flex items-center gap-4">
          <span className="flex items-center gap-1">
            <Timer className="w-3.5 h-3.5 text-slate-500" />
            Total Delay:{' '}
              <strong className="font-mono text-slate-200">
              {Math.round(metrics.totalDelaySeconds)} veh-sec
            </strong>
          </span>
                    <span className="flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            Idle Fuel Est:{' '}
                        <strong className="font-mono text-slate-200">
              {metrics.estimatedFuelWastedLiters.toFixed(2)} L
            </strong>
          </span>
                </div>

                <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <RefreshCw className="w-3.5 h-3.5 text-sky-400" />
            Active Mode:{' '}
              <strong className="uppercase font-mono text-sky-300">{controlMode}</strong>
          </span>
                    {metrics.sensorFaultActive && (
                        <span className="text-rose-400 font-bold bg-rose-500/20 px-2 py-0.5 rounded text-[11px] border border-rose-500/30 animate-pulse">
              ⚠️ SENSOR FAULT - FALLBACK ACTIVE
            </span>
                    )}
                </div>
            </div>
        </div>
    );
};
