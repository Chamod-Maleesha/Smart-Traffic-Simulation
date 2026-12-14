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

// ================= Canvas Drawing Helpers ================= //

function drawTerrain(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = '#0b101b';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const cornerSize = CENTER_X - HALF_ROAD; // 270
    const blocks = [
        { x: 0, y: 0 },
        { x: CENTER_X + HALF_ROAD, y: 0 },
        { x: 0, y: CENTER_Y + HALF_ROAD },
        { x: CENTER_X + HALF_ROAD, y: CENTER_Y + HALF_ROAD },
    ];

    blocks.forEach((b) => {
        // Subtle grassy/park corner block
        ctx.fillStyle = '#0f1722';
        ctx.fillRect(b.x + 10, b.y + 10, cornerSize - 24, cornerSize - 24);
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(b.x + 10, b.y + 10, cornerSize - 24, cornerSize - 24);

        // Architectural urban footprint details
        ctx.fillStyle = '#141d2c';
        ctx.fillRect(b.x + 28, b.y + 28, 72, 54);
        ctx.fillRect(b.x + 115, b.y + 32, 56, 48);
        ctx.fillRect(b.x + 32, b.y + 105, 86, 62);
        ctx.strokeStyle = '#1f2b3e';
        ctx.lineWidth = 1;
        ctx.strokeRect(b.x + 28, b.y + 28, 72, 54);
        ctx.strokeRect(b.x + 115, b.y + 32, 56, 48);
        ctx.strokeRect(b.x + 32, b.y + 105, 86, 62);
    });
}

function drawRoads(ctx: CanvasRenderingContext2D) {
    // Vertical Road
    ctx.fillStyle = '#18202c';
    ctx.fillRect(CENTER_X - HALF_ROAD, 0, ROAD_WIDTH, CANVAS_HEIGHT);

    // Horizontal Road
    ctx.fillRect(0, CENTER_Y - HALF_ROAD, CANVAS_WIDTH, ROAD_WIDTH);

    // Central Intersection Box
    ctx.fillStyle = '#1c2635';
    ctx.fillRect(CENTER_X - HALF_ROAD, CENTER_Y - HALF_ROAD, ROAD_WIDTH, ROAD_WIDTH);

    // Curb Borders
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.5;
    const cx = CENTER_X;
    const cy = CENTER_Y;
    const hr = HALF_ROAD;

    ctx.beginPath();
    // NW corner
    ctx.moveTo(0, cy - hr);
    ctx.lineTo(cx - hr, cy - hr);
    ctx.lineTo(cx - hr, 0);
    // NE corner
    ctx.moveTo(cx + hr, 0);
    ctx.lineTo(cx + hr, cy - hr);
    ctx.lineTo(CANVAS_WIDTH, cy - hr);
    // SW corner
    ctx.moveTo(0, cy + hr);
    ctx.lineTo(cx - hr, cy + hr);
    ctx.lineTo(cx - hr, CANVAS_HEIGHT);
    // SE corner
    ctx.moveTo(cx + hr, CANVAS_HEIGHT);
    ctx.lineTo(cx + hr, cy + hr);
    ctx.lineTo(CANVAS_WIDTH, cy + hr);
    ctx.stroke();
}

function drawMarkings(ctx: CanvasRenderingContext2D) {
    const cx = CENTER_X;
    const cy = CENTER_Y;
    const hr = HALF_ROAD;

    // 1. Double Yellow Center Lines
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2;
    ctx.beginPath();
    // North leg
    ctx.moveTo(cx - 2, 0);
    ctx.lineTo(cx - 2, cy - hr - 24);
    ctx.moveTo(cx + 2, 0);
    ctx.lineTo(cx + 2, cy - hr - 24);
    // South leg
    ctx.moveTo(cx - 2, cy + hr + 24);
    ctx.lineTo(cx - 2, CANVAS_HEIGHT);
    ctx.moveTo(cx + 2, cy + hr + 24);
    ctx.lineTo(cx + 2, CANVAS_HEIGHT);
    // West leg
    ctx.moveTo(0, cy - 2);
    ctx.lineTo(cx - hr - 24, cy - 2);
    ctx.moveTo(0, cy + 2);
    ctx.lineTo(cx - hr - 24, cy + 2);
    // East leg
    ctx.moveTo(cx + hr + 24, cy - 2);
    ctx.lineTo(CANVAS_WIDTH, cy - 2);
    ctx.moveTo(cx + hr + 24, cy + 2);
    ctx.lineTo(CANVAS_WIDTH, cy + 2);
    ctx.stroke();

    // 2. Dashed White Lane Dividers
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([12, 12]);
    ctx.beginPath();
    // Vertical lane dividers (at cx +- 40)
    [cx - 40, cx + 40].forEach((lx) => {
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, cy - hr - 24);
        ctx.moveTo(lx, cy + hr + 24);
        ctx.lineTo(lx, CANVAS_HEIGHT);
    });
    // Horizontal lane dividers (at cy +- 40)
    [cy - 40, cy + 40].forEach((ly) => {
        ctx.moveTo(0, ly);
        ctx.lineTo(cx - hr - 24, ly);
        ctx.moveTo(cx + hr + 24, ly);
        ctx.lineTo(CANVAS_WIDTH, ly);
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // 3. Thick White Stop Lines (inbound half of each road)
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    // North approach (left side)
    ctx.moveTo(cx - hr, STOP_LINES.north);
    ctx.lineTo(cx, STOP_LINES.north);
    // South approach (right side)
    ctx.moveTo(cx, STOP_LINES.south);
    ctx.lineTo(cx + hr, STOP_LINES.south);
    // West approach (bottom side)
    ctx.moveTo(STOP_LINES.west, cy);
    ctx.lineTo(STOP_LINES.west, cy + hr);
    // East approach (top side)
    ctx.moveTo(STOP_LINES.east, cy - hr);
    ctx.lineTo(STOP_LINES.east, cy);
    ctx.stroke();

    // 4. Zebra Pedestrian Crosswalks
    drawZebra(ctx, cx - hr + 6, cx + hr - 6, cy - hr - 20, cy - hr - 5, 'horizontal');
    drawZebra(ctx, cx - hr + 6, cx + hr - 6, cy + hr + 5, cy + hr + 20, 'horizontal');
    drawZebra(ctx, cx - hr - 20, cx - hr - 5, cy - hr + 6, cy + hr - 6, 'vertical');
    drawZebra(ctx, cx + hr + 5, cx + hr + 20, cy - hr + 6, cy + hr - 6, 'vertical');

    // 5. Intersection Boundary Box Hatching
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.2)';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - hr + 2, cy - hr + 2, ROAD_WIDTH - 4, ROAD_WIDTH - 4);

    // 6. Directional Pavement Arrows
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    drawArrow(ctx, cx - 22, cy - hr - 50, Math.PI / 2);
    drawArrow(ctx, cx - 56, cy - hr - 50, Math.PI / 2);
    drawArrow(ctx, cx + 22, cy + hr + 50, -Math.PI / 2);
    drawArrow(ctx, cx + 56, cy + hr + 50, -Math.PI / 2);
    drawArrow(ctx, cx - hr - 50, cy + 22, 0);
    drawArrow(ctx, cx - hr - 50, cy + 56, 0);
    drawArrow(ctx, cx + hr + 50, cy - 22, Math.PI);
    drawArrow(ctx, cx + hr + 50, cy - 56, Math.PI);
}

function drawZebra(
    ctx: CanvasRenderingContext2D,
    x1: number,
    x2: number,
    y1: number,
    y2: number,
    orient: 'horizontal' | 'vertical'
) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    if (orient === 'horizontal') {
        for (let x = x1; x < x2 - 6; x += 12) {
            ctx.fillRect(x, y1, 6, y2 - y1);
        }
    } else {
        for (let y = y1; y < y2 - 6; y += 12) {
            ctx.fillRect(x1, y, x2 - x1, 6);
        }
    }
}

function drawArrow(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.lineTo(4, -2);
    ctx.lineTo(4, -6);
    ctx.lineTo(13, 0);
    ctx.lineTo(4, 6);
    ctx.lineTo(4, 2);
    ctx.lineTo(-12, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function drawSensors(
    ctx: CanvasRenderingContext2D,
    directionStates: Record<Direction, DirectionState>
) {
    const cx = CENTER_X;
    const cy = CENTER_Y;
    const hr = HALF_ROAD;

    const zones: Record<Direction, { x: number; y: number; w: number; h: number }> = {
        north: { x: cx - hr + 5, y: STOP_LINES.north - 165, w: hr - 10, h: 135 },
        south: { x: cx + 5, y: STOP_LINES.south + 30, w: hr - 10, h: 135 },
        west: { x: STOP_LINES.west - 165, y: cy + 5, w: 135, h: hr - 10 },
        east: { x: STOP_LINES.east + 30, y: cy - hr + 5, w: 135, h: hr - 10 },
    };

    (['north', 'south', 'east', 'west'] as Direction[]).forEach((dir) => {
        const state = directionStates[dir];
        const z = zones[dir];

        ctx.save();
        if (!state.sensorWorking) {
            ctx.strokeStyle = '#ef4444';
            ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
            ctx.setLineDash([5, 5]);
        } else if (state.sensorOccupancy) {
            ctx.strokeStyle = '#10b981';
            ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
            ctx.shadowColor = '#10b981';
            ctx.shadowBlur = 8;
        } else {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
            ctx.fillStyle = 'rgba(56, 189, 248, 0.04)';
        }

        ctx.lineWidth = 1.5;
        ctx.fillRect(z.x, z.y, z.w, z.h);
        ctx.strokeRect(z.x, z.y, z.w, z.h);
        ctx.restore();
    });
}

function drawVehicles(
    ctx: CanvasRenderingContext2D,
    vehicles: Vehicle[],
    selectedVehicle?: Vehicle | null
) {
    vehicles.forEach((v) => {
        ctx.save();
        ctx.translate(v.x, v.y);

        let angle = 0;
        if (v.origin === 'north') angle = Math.PI / 2;
        else if (v.origin === 'south') angle = -Math.PI / 2;
        else if (v.origin === 'west') angle = 0;
        else angle = Math.PI;
        ctx.rotate(angle);

        const halfL = v.length / 2;
        const halfW = v.width / 2;

        if (selectedVehicle?.id === v.id) {
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.5;
            ctx.strokeRect(-halfL - 4, -halfW - 4, v.length + 8, v.width + 8);
        }

        // Drop Shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
        ctx.beginPath();
        ctx.roundRect(-halfL + 2, -halfW + 2, v.length, v.width, v.type === 'motorcycle' ? 5 : 4);
        ctx.fill();

        // Vehicle Body
        ctx.fillStyle = v.color;
        ctx.beginPath();
        ctx.roundRect(-halfL, -halfW, v.length, v.width, v.type === 'motorcycle' ? 5 : 4);
        ctx.fill();

        // Detail per type
        if (v.type === 'bus') {
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(halfL * 0.45, -halfW * 0.78, halfL * 0.35, v.width * 0.78);
            ctx.fillStyle = 'rgba(255,255,255,0.22)';
            ctx.fillRect(-halfL * 0.7, -halfW * 0.6, v.length * 0.55, v.width * 0.6);
        } else if (v.type === 'motorcycle') {
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(-2, -halfW * 0.65, 5, v.width * 0.65);
        } else {
            // Windshield & rear window
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(halfL * 0.12, -halfW * 0.72, halfL * 0.38, v.width * 0.72);
            ctx.fillRect(-halfL * 0.62, -halfW * 0.68, halfL * 0.25, v.width * 0.68);
        }

        // Brake Lights
        ctx.fillStyle = v.speed < 4 ? '#ff2d55' : '#7f1d1d';
        ctx.fillRect(-halfL, -halfW + 1, 2.5, 3.5);
        ctx.fillRect(-halfL, halfW - 4.5, 2.5, 3.5);

        // Headlights
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(halfL - 2, -halfW + 1, 2.5, 3.5);
        ctx.fillRect(halfL - 2, halfW - 4.5, 2.5, 3.5);

        // Emergency Strobe
        if (v.isEmergency) {
            const isRed = Math.sin(v.sirenState || 0) > 0;
            const strobe = isRed ? '#ef4444' : '#3b82f6';
            ctx.save();
            ctx.shadowColor = strobe;
            ctx.shadowBlur = 14;
            ctx.fillStyle = strobe;
            ctx.fillRect(-4, -halfW * 0.65, 8, v.width * 0.65);
            ctx.restore();
        }

        ctx.restore();
    });
}

function drawSignals(
    ctx: CanvasRenderingContext2D,
    signals: Record<Direction, SignalColor>,
    directionStates: Record<Direction, DirectionState>
) {
    const cx = CENTER_X;
    const cy = CENTER_Y;
    const hr = HALF_ROAD;

    const heads: Record<Direction, { x: number; y: number }> = {
        north: { x: cx - hr - 18, y: cy - hr - 24 },
        south: { x: cx + hr + 18, y: cy + hr + 24 },
        west: { x: cx - hr - 24, y: cy + hr + 18 },
        east: { x: cx + hr + 24, y: cy - hr - 18 },
    };

    (['north', 'south', 'east', 'west'] as Direction[]).forEach((dir) => {
        const pos = heads[dir];
        const color = signals[dir];
        const rem = Math.ceil(directionStates[dir].targetPhaseDuration);

        ctx.save();
        ctx.translate(pos.x, pos.y);

        // Housing
        ctx.fillStyle = '#090d16';
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(-11, -24, 22, 48, 5);
        ctx.fill();
        ctx.stroke();

        const lamps: { c: SignalColor; y: number; on: string; off: string }[] = [
            { c: 'red', y: -14, on: '#ef4444', off: '#450a0a' },
            { c: 'yellow', y: 0, on: '#eab308', off: '#422006' },
            { c: 'green', y: 14, on: '#10b981', off: '#022c22' },
        ];

        lamps.forEach((lamp) => {
            ctx.beginPath();
            ctx.arc(0, lamp.y, 5, 0, Math.PI * 2);
            if (color === lamp.c) {
                ctx.save();
                ctx.shadowColor = lamp.on;
                ctx.shadowBlur = 12;
                ctx.fillStyle = lamp.on;
                ctx.fill();
                ctx.restore();
            } else {
                ctx.fillStyle = lamp.off;
                ctx.fill();
            }
        });

        // Countdown Badge
        if (color !== 'red') {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
            ctx.strokeStyle = color === 'green' ? '#10b981' : '#eab308';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.roundRect(14, -9, 22, 18, 4);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = color === 'green' ? '#34d399' : '#fde047';
            ctx.font = 'bold 10px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(`${rem}s`, 25, 0);
        }

        ctx.restore();
    });
}

function drawHud(
    ctx: CanvasRenderingContext2D,
    directionStates: Record<Direction, DirectionState>,
    emergencyActive: boolean,
    emergencyDirection: Direction | null
) {
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const drawDirTag = (x: number, y: number, label: string, sub: string, color: string) => {
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(x - 62, y - 16, 124, 32, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 10px monospace';
        ctx.fillText(label, x, y - 5);

        ctx.fillStyle = color;
        ctx.font = '10px monospace';
        ctx.fillText(sub, x, y + 7);
        ctx.restore();
    };

    drawDirTag(
        130,
        36,
        'NORTH APPROACH (SB)',
        `Q: ${directionStates.north.waitingVehiclesCount} | Score: ${directionStates.north.demandScore.toFixed(0)}`,
        '#38bdf8'
    );
    drawDirTag(
        CANVAS_WIDTH - 130,
        36,
        'EAST APPROACH (WB)',
        `Q: ${directionStates.east.waitingVehiclesCount} | Score: ${directionStates.east.demandScore.toFixed(0)}`,
        '#f59e0b'
    );
    drawDirTag(
        130,
        CANVAS_HEIGHT - 58,
        'WEST APPROACH (EB)',
        `Q: ${directionStates.west.waitingVehiclesCount} | Score: ${directionStates.west.demandScore.toFixed(0)}`,
        '#a855f7'
    );
    drawDirTag(
        CANVAS_WIDTH - 130,
        CANVAS_HEIGHT - 58,
        'SOUTH APPROACH (NB)',
        `Q: ${directionStates.south.waitingVehiclesCount} | Score: ${directionStates.south.demandScore.toFixed(0)}`,
        '#10b981'
    );

    if (emergencyActive && emergencyDirection) {
        ctx.save();
        ctx.fillStyle = 'rgba(225, 29, 72, 0.92)';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(CENTER_X - 155, 72, 310, 26, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(
            `🚨 EMERGENCY PRIORITY: ${emergencyDirection.toUpperCase()} GREEN CORRIDOR`,
            CENTER_X,
            85
        );
        ctx.restore();
    }
}
