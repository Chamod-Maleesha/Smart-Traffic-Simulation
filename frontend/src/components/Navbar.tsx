import React from 'react';
import { ControlMode } from '../types/traffic';
import { Clock, BookOpen, AlertTriangle, Siren, Cpu } from 'lucide-react';

interface NavbarProps {
    elapsedSeconds: number;
    controlMode: ControlMode;
    isRunning: boolean;
    emergencyActive: boolean;
    sensorFaultActive: boolean;
    backendConnected?: boolean;
    onOpenTheory: () => void;
    activeView: 'simulation' | 'benchmark' | 'reports';
    setActiveView: (view: 'simulation' | 'benchmark' | 'reports') => void;
}

export const Navbar: React.FC<NavbarProps> = ({
                                                  elapsedSeconds,
                                                  controlMode,
                                                  isRunning,
                                                  emergencyActive,
                                                  sensorFaultActive,
                                                  backendConnected = false,
                                                  onOpenTheory,
                                                  activeView,
                                                  setActiveView,
                                              }) => {
    const formatTime = (totalSec: number) => {
        const mins = Math.floor(totalSec / 60);
        const secs = Math.floor(totalSec % 60);
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <header className="bg-slate-950/90 border-b border-slate-800 backdrop-blur-md sticky top-0 z-40 px-4 py-3">
            <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
                {/* Brand & Title */}
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/20">
                        <Cpu className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-sm font-bold text-slate-100 tracking-wide">
                                Dynamic Traffic Light Control & Simulation System
                            </h1>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-400 border border-sky-500/30">
                4-Way Adaptive
              </span>
                        </div>
                        <p className="text-[11px] text-slate-400">
                            AI-Assisted Adaptive Signal Optimization • Real-Time Intersection Control
                        </p>
                    </div>
                </div>

                {/* View Switcher Tabs */}
                <div className="flex items-center bg-slate-900 border border-slate-800 p-1 rounded-xl text-xs">
                    <button
                        onClick={() => setActiveView('simulation')}
                        className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                            activeView === 'simulation'
                                ? 'bg-sky-500/20 text-sky-300 font-semibold border border-sky-500/30 shadow-sm'
                                : 'text-slate-400 hover:text-slate-200'
                        }`}
                    >
                        Live Intersection
                    </button>
                    <button
                        onClick={() => setActiveView('benchmark')}
                        className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                            activeView === 'benchmark'
                                ? 'bg-sky-500/20 text-sky-300 font-semibold border border-sky-500/30 shadow-sm'
                                : 'text-slate-400 hover:text-slate-200'
                        }`}
                    >
                        Fixed vs. Adaptive
                    </button>
                    <button
                        onClick={() => setActiveView('reports')}
                        className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                            activeView === 'reports'
                                ? 'bg-sky-500/20 text-sky-300 font-semibold border border-sky-500/30 shadow-sm'
                                : 'text-slate-400 hover:text-slate-200'
                        }`}
                    >
                        Data & Reports
                    </button>
                </div>

                {/* Status Indicators & Clock */}
                <div className="flex items-center gap-3">
                    {emergencyActive && (
                        <div className="flex items-center gap-1.5 bg-rose-500/20 border border-rose-500/40 text-rose-300 px-2.5 py-1 rounded-lg text-xs font-mono font-bold animate-pulse">
                            <Siren className="w-3.5 h-3.5 text-rose-400" />
                            EMERGENCY PREEMPTION
                        </div>
                    )}

                    {sensorFaultActive && !emergencyActive && (
                        <div className="flex items-center gap-1 bg-amber-500/20 border border-amber-500/40 text-amber-300 px-2.5 py-1 rounded-lg text-xs font-mono font-semibold">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                            SENSOR FALLBACK
                        </div>
                    )}

                    <div
                        className={`px-2 py-1 rounded-lg text-[11px] font-mono font-semibold border ${
                            backendConnected
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                                : 'bg-slate-900 text-slate-400 border-slate-800'
                        }`}
                        title="Spring Cloud API Gateway (http://localhost:8080)"
                    >
                        {backendConnected ? '● API: ONLINE' : '○ API: LOCAL'}
                    </div>

                    <div
                        className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold border ${
                            controlMode === 'adaptive'
                                ? 'bg-sky-500/10 text-sky-400 border-sky-500/30'
                                : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                        }`}
                    >
                        {controlMode === 'adaptive' ? '⚡ ADAPTIVE' : '⏱️ FIXED-TIME'}
                    </div>

                    <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-lg text-xs font-mono text-slate-200">
                        <Clock className="w-3.5 h-3.5 text-sky-400" />
                        <span className="font-bold">{formatTime(elapsedSeconds)}</span>
                        <span
                            className={`w-2 h-2 rounded-full ml-1 ${
                                isRunning ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                            }`}
                        />
                    </div>

                    <button
                        onClick={onOpenTheory}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 text-xs font-medium transition-colors"
                    >
                        <BookOpen className="w-3.5 h-3.5 text-purple-400" />
                        <span className="hidden sm:inline">Theory & Formulation</span>
                    </button>
                </div>
            </div>
        </header>
    );
};
