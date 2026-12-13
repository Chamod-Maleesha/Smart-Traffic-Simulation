import React, { useEffect, useRef } from 'react';
import {
    CANVAS_HEIGHT,
    CANVAS_WIDTH,
    CENTER_X,
    CENTER_Y,
    HALF_ROAD,
    ROAD_WIDTH,
    STOP_LINES,
} from '../simulation/SimulationEngine';
import {
    Direction,
    DirectionState,
    SignalColor,
    Vehicle,
} from '../types/traffic';
import { Radio, ShieldAlert } from 'lucide-react';

interface IntersectionCanvasProps {
    vehicles: Vehicle[];
    directionStates: Record<Direction, DirectionState>;
    signals: Record<Direction, SignalColor>;
    emergencyActive: boolean;
    emergencyDirection: Direction | null;
    onSpawnEmergency?: (direction: Direction) => void;
    selectedVehicle?: Vehicle | null;
    onSelectVehicle?: (v: Vehicle | null) => void;
}

export const IntersectionCanvas: React.FC<IntersectionCanvasProps> = ({
                                                                          vehicles,
                                                                          directionStates,
                                                                          signals,
                                                                          emergencyActive,
                                                                          emergencyDirection,
                                                                          onSpawnEmergency,
                                                                          selectedVehicle,
                                                                          onSelectVehicle,
                                                                      }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const dpr = window.devicePixelRatio || 1;
        if (canvas.width !== CANVAS_WIDTH * dpr) {
            canvas.width = CANVAS_WIDTH * dpr;
            canvas.height = CANVAS_HEIGHT * dpr;
        }
