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

                {/* Speed Multipliers & Duration */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="flex items-center justify-between bg-slate-950/80 p-1.5 rounded-xl border border-slate-800">
            <span className="text-[11px] text-slate-400 px-1.5 flex items-center gap-1 font-mono">
              <FastForward className="w-3.5 h-3.5 text-sky-400" />
              Speed:
            </span>
                        <div className="flex items-center gap-0.5">
                            {[0.5, 1, 2, 5, 10].map((spd) => (
                                <button
                                    key={spd}
                                    onClick={() => onUpdateConfig({ ...config, simulationSpeed: spd })}
                                    className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-medium transition-colors ${
                                        config.simulationSpeed === spd
                                            ? 'bg-sky-500 text-slate-950 font-bold'
                                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                                    }`}
                                >
                                    {spd}x
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex items-center justify-between bg-slate-950/80 p-1.5 rounded-xl border border-slate-800">
            <span className="text-[11px] text-slate-400 px-1.5 flex items-center gap-1 font-mono">
              <Clock className="w-3.5 h-3.5 text-purple-400" />
              Duration:
            </span>
                        <select
                            value={config.simulationDuration}
                            onChange={(e) =>
                                onUpdateConfig({
                                    ...config,
                                    simulationDuration: parseInt(e.target.value, 10),
                                })
                            }
                            className="bg-slate-900 border border-slate-700 text-slate-200 rounded px-2 py-0.5 text-[11px] font-mono"
                        >
                            <option value={0}>Continuous</option>
                            <option value={60}>60s Run</option>
                            <option value={120}>120s Run</option>
                            <option value={180}>180s Run</option>
                            <option value={300}>300s Run</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* 2. Control Mode Selector (Adaptive vs Fixed) */}
            <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800/80 space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    Signal Control Mode
                </label>
                <div className="grid grid-cols-2 gap-2">
                    <button
                        onClick={() => onUpdateConfig({ ...config, controlMode: 'adaptive' })}
                        className={`py-2 px-3 rounded-lg text-xs font-medium border text-left transition-all ${
                            config.controlMode === 'adaptive'
                                ? 'bg-sky-500/20 border-sky-500/60 text-sky-200 shadow-sm'
                                : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                    >
                        <div className="font-bold text-sky-400">⚡ Adaptive Control</div>
                        <div className="text-[10px] text-slate-400 mt-0.5 leading-tight">
                            Dynamic demand scoring & vehicle gap detection
                        </div>
                    </button>

                    <button
                        onClick={() => onUpdateConfig({ ...config, controlMode: 'fixed' })}
                        className={`py-2 px-3 rounded-lg text-xs font-medium border text-left transition-all ${
                            config.controlMode === 'fixed'
                                ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 shadow-sm'
                                : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                    >
                        <div className="font-bold text-amber-400">⏱️ Fixed-Time Mode</div>
                        <div className="text-[10px] text-slate-400 mt-0.5 leading-tight">
                            Pre-timed cycle (Baseline comparison)
                        </div>
                    </button>
                </div>

                <button
                    onClick={onManualPhaseSwitch}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 transition-colors"
                    title="Safely transition signal via Yellow & All-Red clearance (Shortcut: S)"
                >
                    <RefreshCw className="w-3.5 h-3.5 text-sky-400" />
                    Manual Phase Switch (N-S ⇄ E-W)
                </button>
            </div>

            {/* 3. All 7 Traffic Scenarios */}
            <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-emerald-400" />
            Traffic Scenarios (7 Presets)
          </span>
                    <span className="text-[10px] font-mono uppercase text-slate-500">Presets</span>
                </label>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-xs">
                    {[
                        { id: 'low', label: '🟢 Low Density' },
                        { id: 'moderate', label: '🟡 Moderate' },
                        { id: 'heavy', label: '🔴 Heavy Traffic' },
                        { id: 'uneven', label: '⚖️ Uneven Flow' },
                        { id: 'rush_hour', label: '🌊 Rush Hour' },
                        { id: 'fluctuating', label: '🎲 Fluctuating' },
                        { id: 'emergency', label: '🚑 Emergency' },
                    ].map((item) => (
                        <button
                            key={item.id}
                            onClick={() => handleScenarioChange(item.id as TrafficScenario)}
                            className={`py-1.5 px-2 rounded-lg font-medium text-xs border transition-colors ${
                                config.scenario === item.id
                                    ? 'bg-slate-800 border-sky-400 text-sky-300 font-semibold shadow-sm'
                                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                            }`}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* 4. Directional Arrival Rates & Vehicle Speed */}
            <div className="space-y-2 bg-slate-950/50 p-2.5 rounded-xl border border-slate-800/80">
                <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-sky-400" />
            Directional Arrival Rates (Veh/Min)
          </span>
                    <span className="text-[10px] font-mono text-slate-400">
            Total: {Object.values(config.arrivalRates).reduce((a, b) => a + b, 0)} vpm
          </span>
                </label>

                <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                    {(['north', 'south', 'east', 'west'] as Direction[]).map((dir) => (
                        <div key={dir} className="space-y-0.5">
                            <div className="flex justify-between text-slate-400 text-[11px]">
                                <span className="capitalize font-mono">{dir}:</span>
                                <span className="font-mono text-slate-200 font-bold">
                  {config.arrivalRates[dir]} vpm
                </span>
                            </div>
                            <input
                                type="range"
                                min="5"
                                max="80"
                                step="5"
                                value={config.arrivalRates[dir]}
                                onChange={(e) => handleArrivalRateChange(dir, parseInt(e.target.value, 10))}
                                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-400"
                            />
                        </div>
                    ))}
                </div>

                {/* Base Vehicle Cruise Speed */}
                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400 flex items-center gap-1 font-mono shrink-0">
            <Gauge className="w-3.5 h-3.5 text-emerald-400" />
            Vehicle Speed: <strong className="text-slate-200">{config.vehicleSpeedKmh} km/h</strong>
          </span>
                    <input
                        type="range"
                        min="25"
                        max="70"
                        step="5"
                        value={config.vehicleSpeedKmh}
                        onChange={(e) =>
                            onUpdateConfig({ ...config, vehicleSpeedKmh: parseInt(e.target.value, 10) })
                        }
                        className="w-32 h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                    />
                </div>
            </div>

            {/* 5. Emergency Vehicle Dispatch Controls */}
            <div className="bg-rose-950/20 border border-rose-900/40 p-2.5 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-rose-300 flex items-center gap-1.5">
            <Siren className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
            Emergency Preemption Dispatch
          </span>
                </div>

                <div className="grid grid-cols-3 gap-1.5 text-xs">
                    <select
                        value={selectedEmergencyType}
                        onChange={(e) => setSelectedEmergencyType(e.target.value as EmergencyType)}
                        className="bg-slate-900 border border-slate-700 text-slate-200 rounded px-2 py-1 text-xs"
                    >
                        <option value="ambulance">🚑 Ambulance</option>
                        <option value="fire_engine">🚒 Fire Engine</option>
                        <option value="police">🚓 Police Car</option>
                    </select>

                    <select
                        value={selectedEmergencyDir}
                        onChange={(e) => setSelectedEmergencyDir(e.target.value as Direction)}
                        className="bg-slate-900 border border-slate-700 text-slate-200 rounded px-2 py-1 text-xs"
                    >
                        <option value="north">Approach: North</option>
                        <option value="south">Approach: South</option>
                        <option value="east">Approach: East</option>
                        <option value="west">Approach: West</option>
                    </select>

                    <button
                        onClick={() => onSpawnEmergency(selectedEmergencyDir, selectedEmergencyType)}
                        className="bg-rose-600 hover:bg-rose-500 text-white font-bold rounded px-2 py-1 text-xs shadow-md shadow-rose-900/50 transition-colors"
                    >
                        Dispatch Unit
                    </button>
                </div>
            </div>

            {/* 6. Sensor Failure Diagnostics & Toggles */}
            <div className="bg-slate-950/50 p-2.5 rounded-xl border border-slate-800/80 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-300 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            Sensor Fault Simulation
          </span>
                    <span className="text-[10px] text-slate-500">Click to toggle sensor</span>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                    {(['north', 'south', 'east', 'west'] as Direction[]).map((dir) => {
                        const isWorking = sensorWorkingStates[dir];
                        return (
                            <button
                                key={dir}
                                onClick={() => onToggleSensor(dir)}
                                className={`py-1 px-1.5 rounded text-[11px] font-mono font-semibold uppercase border transition-colors ${
                                    isWorking
                                        ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-400 hover:bg-emerald-900/40'
                                        : 'bg-rose-950/40 border-rose-500/60 text-rose-400 hover:bg-rose-900/40 animate-pulse'
                                }`}
                            >
                                {dir[0].toUpperCase()}: {isWorking ? 'OK' : 'ERR'}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* 7. Collapsible Advanced Settings */}
            <div className="border-t border-slate-800/80 pt-2">
                <button
                    onClick={() => setShowAdvanced(!showAdvanced)}
                    className="w-full flex items-center justify-between text-xs text-slate-400 hover:text-slate-200 py-1 transition-colors"
                >
          <span className="flex items-center gap-1.5 font-medium">
            <Settings className="w-3.5 h-3.5 text-slate-400" />
            Signal Timings & Vehicle Mix (%)
          </span>
                    {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>

                {showAdvanced && (
                    <div className="mt-3 space-y-3 bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs">
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-[11px] text-slate-400">Min Green: {config.minGreenTime}s</label>
                                <input
                                    type="range"
                                    min="5"
                                    max="20"
                                    value={config.minGreenTime}
                                    onChange={(e) =>
                                        onUpdateConfig({ ...config, minGreenTime: parseInt(e.target.value, 10) })
                                    }
                                    className="w-full h-1 bg-slate-800 rounded accent-sky-400"
                                />
                            </div>

                            <div>
                                <label className="text-[11px] text-slate-400">Max Green: {config.maxGreenTime}s</label>
                                <input
                                    type="range"
                                    min="25"
                                    max="70"
                                    value={config.maxGreenTime}
                                    onChange={(e) =>
                                        onUpdateConfig({ ...config, maxGreenTime: parseInt(e.target.value, 10) })
                                    }
                                    className="w-full h-1 bg-slate-800 rounded accent-sky-400"
                                />
                            </div>

                            <div>
                                <label className="text-[11px] text-slate-400">Yellow: {config.yellowTime}s</label>
                                <input
                                    type="range"
                                    min="2"
                                    max="6"
                                    step="0.5"
                                    value={config.yellowTime}
                                    onChange={(e) =>
                                        onUpdateConfig({ ...config, yellowTime: parseFloat(e.target.value) })
                                    }
                                    className="w-full h-1 bg-slate-800 rounded accent-amber-400"
                                />
                            </div>

                            <div>
                                <label className="text-[11px] text-slate-400">All-Red: {config.allRedTime}s</label>
                                <input
                                    type="range"
                                    min="1"
                                    max="5"
                                    step="0.5"
                                    value={config.allRedTime}
                                    onChange={(e) =>
                                        onUpdateConfig({ ...config, allRedTime: parseFloat(e.target.value) })
                                    }
                                    className="w-full h-1 bg-slate-800 rounded accent-rose-400"
                                />
                            </div>
                        </div>

                        {/* Fixed Mode Durations */}
                        <div className="pt-2 border-t border-slate-800">
              <span className="text-[11px] font-semibold text-slate-300">
                Fixed-Time Cycle Phase Durations:
              </span>
                            <div className="grid grid-cols-2 gap-2 mt-1">
                                <div>
                  <span className="text-[10px] text-slate-400">
                    N-S Green: {config.fixedGreenTime.northSouth}s
                  </span>
                                    <input
                                        type="range"
                                        min="15"
                                        max="60"
                                        value={config.fixedGreenTime.northSouth}
                                        onChange={(e) =>
                                            onUpdateConfig({
                                                ...config,
                                                fixedGreenTime: {
                                                    ...config.fixedGreenTime,
                                                    northSouth: parseInt(e.target.value, 10),
                                                },
                                            })
                                        }
                                        className="w-full h-1 bg-slate-800 rounded accent-amber-400"
                                    />
                                </div>
                                <div>
                  <span className="text-[10px] text-slate-400">
                    E-W Green: {config.fixedGreenTime.eastWest}s
                  </span>
                                    <input
                                        type="range"
                                        min="15"
                                        max="60"
                                        value={config.fixedGreenTime.eastWest}
                                        onChange={(e) =>
                                            onUpdateConfig({
                                                ...config,
                                                fixedGreenTime: {
                                                    ...config.fixedGreenTime,
                                                    eastWest: parseInt(e.target.value, 10),
                                                },
                                            })
                                        }
                                        className="w-full h-1 bg-slate-800 rounded accent-amber-400"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Editable Vehicle Composition Mix */}
                        <div className="pt-2 border-t border-slate-800 text-[11px] space-y-2">
              <span className="font-semibold text-slate-300 block">
                Vehicle Composition Mix (Auto-balanced to 100%):
              </span>
                            <div className="grid grid-cols-2 gap-2 font-mono">
                                {(
                                    [
                                        { key: 'car', label: 'Cars' },
                                        { key: 'bus', label: 'Buses' },
                                        { key: 'motorcycle', label: 'Motorcycles' },
                                        { key: 'van', label: 'Vans' },
                                    ] as const
                                ).map(({ key, label }) => (
                                    <div key={key} className="bg-slate-900 p-1.5 rounded border border-slate-800">
                                        <div className="flex justify-between text-[10px] text-slate-400 mb-0.5">
                                            <span>{label}</span>
                                            <span className="text-slate-200 font-bold">{config.vehicleMix[key]}%</span>
                                        </div>
                                        <input
                                            type="range"
                                            min="0"
                                            max="100"
                                            step="5"
                                            value={config.vehicleMix[key]}
                                            onChange={(e) => handleMixChange(key, parseInt(e.target.value, 10))}
                                            className="w-full h-1 bg-slate-800 rounded accent-sky-400"
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* 8. Keyboard Shortcuts Reference */}
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-2.5 text-[10px] text-slate-400 space-y-1.5">
                <div className="flex items-center gap-1.5 font-semibold text-slate-300 text-[11px]">
                    <Keyboard className="w-3.5 h-3.5 text-sky-400" />
                    Keyboard Shortcuts
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono">
                    <div><kbd className="px-1 py-0.5 bg-slate-800 rounded text-slate-200">Space</kbd> Play / Pause</div>
                    <div><kbd className="px-1 py-0.5 bg-slate-800 rounded text-slate-200">R</kbd> Reset Simulation</div>
                    <div><kbd className="px-1 py-0.5 bg-slate-800 rounded text-slate-200">M</kbd> Adaptive / Fixed</div>
                    <div><kbd className="px-1 py-0.5 bg-slate-800 rounded text-slate-200">S</kbd> Switch Phase</div>
                    <div><kbd className="px-1 py-0.5 bg-slate-800 rounded text-slate-200">A</kbd> Ambulance (N)</div>
                    <div><kbd className="px-1 py-0.5 bg-slate-800 rounded text-slate-200">P</kbd> Police (E) • <kbd className="px-1 py-0.5 bg-slate-800 rounded text-slate-200">F</kbd> Fire (W)</div>
                </div>
            </div>
        </div>
    );
};
