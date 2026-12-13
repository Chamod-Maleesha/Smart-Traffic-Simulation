import React, { useState } from 'react';
import {
    Direction,
    EmergencyType,
    SimulationConfig,
    TrafficScenario,
} from '../types/traffic';
import {
    Play,
    Pause,
    RotateCcw,
    FastForward,
    Settings,
    Siren,
    Sliders,
    AlertTriangle,
    Zap,
    Layers,
    ChevronDown,
    ChevronUp,
    Gauge,
    Clock,
    RefreshCw,
    Keyboard,
} from 'lucide-react';

interface ControlPanelProps {
    config: SimulationConfig;
    isRunning: boolean;
    onTogglePlayPause: () => void;
    onReset: () => void;
    onUpdateConfig: (newConfig: SimulationConfig) => void;
    onSpawnEmergency: (direction: Direction, type: EmergencyType) => void;
    onToggleSensor: (direction: Direction) => void;
    onManualPhaseSwitch: () => void;
    sensorWorkingStates: Record<Direction, boolean>;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
                                                              config,
                                                              isRunning,
                                                              onTogglePlayPause,
                                                              onReset,
                                                              onUpdateConfig,
                                                              onSpawnEmergency,
                                                              onToggleSensor,
                                                              onManualPhaseSwitch,
                                                              sensorWorkingStates,
                                                          }) => {
    const [selectedEmergencyDir, setSelectedEmergencyDir] = useState<Direction>('north');
    const [selectedEmergencyType, setSelectedEmergencyType] = useState<EmergencyType>('ambulance');
    const [showAdvanced, setShowAdvanced] = useState<boolean>(false);

    // All 7 Scenario Presets from project requirements
    const handleScenarioChange = (scenario: TrafficScenario) => {
        const updatedRates: Record<Direction, number> = { ...config.arrivalRates };

        switch (scenario) {
            case 'low':
                updatedRates.north = 12;
                updatedRates.south = 12;
                updatedRates.east = 10;
                updatedRates.west = 10;
                break;
            case 'moderate':
                updatedRates.north = 30;
                updatedRates.south = 30;
                updatedRates.east = 25;
                updatedRates.west = 25;
                break;
            case 'heavy':
                updatedRates.north = 55;
                updatedRates.south = 55;
                updatedRates.east = 50;
                updatedRates.west = 50;
                break;
            case 'uneven':
                updatedRates.north = 65;
                updatedRates.south = 60;
                updatedRates.east = 12;
                updatedRates.west = 15;
                break;
            case 'rush_hour':
                updatedRates.north = 50;
                updatedRates.south = 50;
                updatedRates.east = 40;
                updatedRates.west = 40;
                break;
            case 'fluctuating':
                updatedRates.north = 35;
                updatedRates.south = 35;
                updatedRates.east = 30;
                updatedRates.west = 30;
                break;
            case 'emergency':
                updatedRates.north = 30;
                updatedRates.south = 30;
                updatedRates.east = 25;
                updatedRates.west = 25;
                break;
        }

        onUpdateConfig({
            ...config,
            scenario,
            arrivalRates: updatedRates,
        });

        if (scenario === 'emergency') {
            onSpawnEmergency(selectedEmergencyDir, selectedEmergencyType);
        }
    };

    const handleArrivalRateChange = (dir: Direction, val: number) => {
        onUpdateConfig({
            ...config,
            arrivalRates: {
                ...config.arrivalRates,
                [dir]: val,
            },
        });
    };

    const handleMixChange = (
        key: 'car' | 'bus' | 'motorcycle' | 'van',
        newValue: number
    ) => {
        const clamped = Math.max(0, Math.min(100, newValue));
        const others = (['car', 'bus', 'motorcycle', 'van'] as const).filter(
            (k) => k !== key
        );
        const remaining = 100 - clamped;
        const currentOthersSum = others.reduce((s, k) => s + config.vehicleMix[k], 0);

        const nextMix = { ...config.vehicleMix, [key]: clamped };
        if (currentOthersSum === 0) {
            const share = Math.floor(remaining / 3);
            nextMix[others[0]] = share;
            nextMix[others[1]] = share;
            nextMix[others[2]] = remaining - share * 2;
        } else {
            let allocated = 0;
            others.forEach((k, idx) => {
                if (idx === others.length - 1) {
                    nextMix[k] = Math.max(0, remaining - allocated);
                } else {
                    const val = Math.round((config.vehicleMix[k] / currentOthersSum) * remaining);
                    nextMix[k] = val;
                    allocated += val;
                }
            });
        }

        onUpdateConfig({ ...config, vehicleMix: nextMix });
    };

    return (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-xl backdrop-blur-md space-y-4">
            {/* 1. Main Action Buttons & Speed Multiplier */}
            <div className="space-y-2">
                <div className="flex items-center gap-2">
                    <button
                        onClick={onTogglePlayPause}
                        className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-semibold text-sm transition-all shadow-lg ${
                            isRunning
                                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
                                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20'
                        }`}
                    >
                        {isRunning ? (
                            <>
                                <Pause className="w-4 h-4 fill-current" /> Pause Simulation
                            </>
                        ) : (
                            <>
                                <Play className="w-4 h-4 fill-current" /> Start / Resume
                            </>
                        )}
                    </button>

                    <button
                        onClick={onReset}
                        title="Reset Simulation"
                        className="flex items-center justify-center p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
                    >
                        <RotateCcw className="w-4 h-4" />
                    </button>
                </div>

