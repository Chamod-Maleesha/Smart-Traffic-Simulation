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

