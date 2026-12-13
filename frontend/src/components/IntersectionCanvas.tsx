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
        ctx.resetTransform();
        ctx.scale(dpr, dpr);

        // 1. Background & Urban Blocks
        drawTerrain(ctx);

        // 2. Road Surfaces & Sidewalks
        drawRoads(ctx);

        // 3. Lane Markings, Stop Lines, Crosswalks & Arrows
        drawMarkings(ctx);

        // 4. Virtual Inductive/Vision Sensor Zones
        drawSensors(ctx, directionStates);

        // 5. Animated Vehicles
        drawVehicles(ctx, vehicles, selectedVehicle);

        // 6. Traffic Signal Heads & Countdown Timers
        drawSignals(ctx, signals, directionStates);

        // 7. Directional Labels & Corner Telemetry HUD
        drawHud(ctx, directionStates, emergencyActive, emergencyDirection);
    }, [vehicles, directionStates, signals, emergencyActive, emergencyDirection, selectedVehicle]);

    const handlePointerDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const scaleX = CANVAS_WIDTH / rect.width;
        const scaleY = CANVAS_HEIGHT / rect.height;
        const clickX = (e.clientX - rect.left) * scaleX;
        const clickY = (e.clientY - rect.top) * scaleY;

        const clickedV = vehicles.find(
            (v) => Math.hypot(clickX - v.x, clickY - v.y) < 22
        );
        onSelectVehicle?.(clickedV || null);
    };

    return (
        <div className="relative flex flex-col items-center justify-center p-3 bg-slate-950/90 rounded-2xl border border-slate-800 shadow-2xl backdrop-blur-md w-full">
            {/* Top Status Strip */}
            <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-2.5 px-1 text-xs">
                <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="font-bold font-mono text-slate-100 text-sm">
            4-Way Signalized Intersection
          </span>
                    <span className="bg-sky-500/20 text-sky-400 border border-sky-500/30 px-2 py-0.5 rounded text-[10px] font-mono font-bold">
            2 Inbound Lanes / Approach
          </span>
                </div>

                <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-sm bg-emerald-400/70 inline-block" /> Sensor Occupied
          </span>
                    <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-sm bg-rose-500/80 inline-block" /> Fault
          </span>
                </div>
            </div>

            {/* Main Square Canvas */}
            <div className="relative w-full max-w-[660px] aspect-square rounded-xl overflow-hidden border border-slate-700/60 shadow-inner bg-slate-900">
                <canvas
                    ref={canvasRef}
                    style={{ width: '100%', height: '100%' }}
                    onMouseDown={handlePointerDown}
                    className="cursor-crosshair block"
                />

                {/* Bottom Overlay Controls */}
                <div className="absolute bottom-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                    <div className="flex items-center gap-1.5 bg-slate-950/90 backdrop-blur-md border border-slate-800 px-2.5 py-1 rounded-lg text-[11px] text-slate-300 font-mono shadow-lg pointer-events-auto">
                        <Radio className="w-3.5 h-3.5 text-sky-400" />
                        <span>Click vehicle to inspect telemetry</span>
                    </div>

                    {onSpawnEmergency && (
                        <div className="flex items-center gap-1 bg-slate-950/90 backdrop-blur-md border border-slate-800 p-1 rounded-lg shadow-lg pointer-events-auto">
              <span className="text-[10px] text-rose-300 font-mono font-bold px-1 flex items-center gap-1">
                <ShieldAlert className="w-3 h-3" /> Quick EMS:
              </span>
                            {(['north', 'south', 'east', 'west'] as Direction[]).map((dir) => (
                                <button
                                    key={dir}
                                    onClick={() => onSpawnEmergency(dir)}
                                    className="px-1.5 py-0.5 text-[10px] font-mono font-bold uppercase rounded bg-rose-500/20 hover:bg-rose-500/40 text-rose-300 border border-rose-500/40 transition-colors"
                                    title={`Dispatch Ambulance from ${dir}`}
                                >
                                    {dir[0]}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

