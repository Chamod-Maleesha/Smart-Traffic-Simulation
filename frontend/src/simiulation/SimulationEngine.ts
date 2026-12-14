import {
    Direction,
    DirectionState,
    EmergencyType,
    LivePerformanceMetrics,
    SimulationConfig,
    TimeSeriesPoint,
    Vehicle,
    VehicleType,
} from '../types/traffic';
import { TrafficController } from './TrafficController';

export const CANVAS_WIDTH = 700;
export const CANVAS_HEIGHT = 700;
export const CENTER_X = 350;
export const CENTER_Y = 350;
export const ROAD_WIDTH = 160;
export const HALF_ROAD = ROAD_WIDTH / 2; // 80px

export const STOP_LINES = {
    north: CENTER_Y - HALF_ROAD, // 270 (southbound traffic from north stops here)
    south: CENTER_Y + HALF_ROAD, // 430 (northbound traffic from south stops here)
    west: CENTER_X - HALF_ROAD,  // 270 (eastbound traffic from west stops here)
    east: CENTER_X + HALF_ROAD,  // 430 (westbound traffic from east stops here)
};

const VEHICLE_COLORS = [
    '#38bdf8', // sky
    '#60a5fa', // blue
    '#34d399', // emerald
    '#a78bfa', // violet
    '#f472b6', // pink
    '#94a3b8', // slate
    '#e2e8f0', // light gray
];

export class SimulationEngine {
    public config: SimulationConfig;
    public controller: TrafficController;
    public vehicles: Vehicle[] = [];
    public directionStates: Record<Direction, DirectionState>;
    public metrics: LivePerformanceMetrics;
    public timeSeriesHistory: TimeSeriesPoint[] = [];

    private vehicleIdCounter = 1;
    private simulationClock = 0;
    private spawnTimers: Record<Direction, number> = {
        north: 0.4,
        south: 0.9,
        east: 0.6,
        west: 1.1,
    };
    private timeSeriesIntervalCounter = 0;
    private recentCompletions: number[] = [];

    constructor(config: SimulationConfig) {
        this.config = config;
        this.controller = new TrafficController(config);
        this.directionStates = this.createInitialDirectionStates();
        this.metrics = this.createInitialMetrics();
    }

    private createInitialDirectionStates(): Record<Direction, DirectionState> {
        const createDir = (dir: Direction): DirectionState => ({
            direction: dir,
            signal: dir === 'north' || dir === 'south' ? 'green' : 'red',
            currentPhaseTime: 0,
            targetPhaseDuration:
                dir === 'north' || dir === 'south' ? this.config.fixedGreenTime.northSouth : 0,
            waitingVehiclesCount: 0,
            queueLengthMeters: 0,
            estimatedDensity: 0,
            demandScore: 0,
            timeSinceLastGreen: 0,
            sensorWorking: true,
            sensorDetectedCount: 0,
            sensorOccupancy: false,
            arrivalRatePerMin: this.config.arrivalRates[dir],
            totalPassedVehicles: 0,
            totalWaitTimeAccumulated: 0,
        });

        return {
            north: createDir('north'),
            south: createDir('south'),
            east: createDir('east'),
            west: createDir('west'),
        };
    }

    private createInitialMetrics(): LivePerformanceMetrics {
        return {
            elapsedTime: 0,
            totalVehiclesGenerated: 0,
            totalThroughput: 0,
            currentActiveVehicles: 0,
            averageWaitTime: 0,
            maxWaitTime: 0,
            averageQueueLength: 0,
            maxQueueLength: 0,
            totalDelaySeconds: 0,
            estimatedFuelWastedLiters: 0,
            phaseChangeCount: 0,
            directionalFairnessIndex: 1.0,
            activePhaseGroup: 'north_south',
            emergencyActive: false,
            emergencyDirection: null,
            sensorFaultActive: false,
            throughputPerMinute: 0,
        };
    }

    public reset() {
        this.vehicles = [];
        this.vehicleIdCounter = 1;
        this.simulationClock = 0;
        this.timeSeriesHistory = [];
        this.recentCompletions = [];
        this.timeSeriesIntervalCounter = 0;
        this.spawnTimers = {
            north: 0.4,
            south: 0.9,
            east: 0.6,
            west: 1.1,
        };
        this.controller.reset();
        this.directionStates = this.createInitialDirectionStates();
        this.metrics = this.createInitialMetrics();
    }

    public updateConfig(newConfig: SimulationConfig) {
        this.config = newConfig;
        this.controller.updateConfig(newConfig);
        (['north', 'south', 'east', 'west'] as Direction[]).forEach((dir) => {
            this.directionStates[dir].arrivalRatePerMin = newConfig.arrivalRates[dir];
        });
    }

    public toggleSensorWorking(direction: Direction) {
        const state = this.directionStates[direction];
        state.sensorWorking = !state.sensorWorking;
        this.metrics.sensorFaultActive = (['north', 'south', 'east', 'west'] as Direction[]).some(
            (d) => !this.directionStates[d].sensorWorking
        );
    }

    public spawnEmergencyVehicle(
        direction: Direction = 'north',
        type: EmergencyType = 'ambulance'
    ) {
        const lane = 0;
        const v = this.createVehicle('emergency', direction, lane, type);
        this.vehicles.push(v);
        this.metrics.totalVehiclesGenerated++;
        this.metrics.emergencyActive = true;
        this.metrics.emergencyDirection = direction;
        this.controller.triggerEmergency(direction);
    }

    public manualPhaseSwitch() {
        this.controller.requestManualPhaseSwitch();
    }

    public step(rawDt: number) {
        const dt = rawDt * this.config.simulationSpeed;
        this.simulationClock += dt;
        this.metrics.elapsedTime = this.simulationClock;

        // 1. Spawn incoming vehicles dynamically
        this.handleVehicleSpawning(dt);

        // 2. Compute lane sensor & queue measurements for controller
        this.updateSensorAndQueueMeasurements();

        // 3. Step traffic signal controller (Fixed-Time or Adaptive)
        const ctrlOut = this.controller.step(
            dt,
            this.directionStates,
            this.vehicles,
            this.metrics
        );

        (['north', 'south', 'east', 'west'] as Direction[]).forEach((dir) => {
            const ds = this.directionStates[dir];
            const nextSig = ctrlOut.signals[dir];
            if (ds.signal !== nextSig) {
                ds.currentPhaseTime = 0;
            } else {
                ds.currentPhaseTime += dt;
            }
            ds.signal = nextSig;
            ds.targetPhaseDuration =
                nextSig === 'red' ? 0 : Math.max(0, ctrlOut.phaseRemainingTime);
        });

        // 4. Advance vehicle kinematics & safety following
        this.updateVehicles(dt);

        // 5. Update aggregate performance KPIs & time-series samples
        this.updateAggregatedMetrics(dt);
    }

    private getEffectiveArrivalRate(dir: Direction): number {
        const baseRate = this.config.arrivalRates[dir];

        if (this.config.scenario === 'fluctuating') {
            // Dynamic sinusoidal + stochastic surges per direction
            const phaseOffset =
                dir === 'north' ? 0 : dir === 'east' ? 1.7 : dir === 'south' ? 3.1 : 4.6;
            const wave = Math.sin(this.simulationClock * 0.14 + phaseOffset);
            return Math.max(5, Math.min(90, baseRate * (1 + 0.55 * wave)));
        }

        if (this.config.scenario === 'rush_hour') {
            // Surging tidal waves between N-S and E-W
            const nsPeak = Math.sin(this.simulationClock * 0.08);
            const multiplier =
                dir === 'north' || dir === 'south' ? 1 + 0.35 * nsPeak : 1 - 0.25 * nsPeak;
            return Math.max(8, Math.min(90, baseRate * multiplier));
        }

        return baseRate;
    }

    private handleVehicleSpawning(dt: number) {
        (['north', 'south', 'east', 'west'] as Direction[]).forEach((dir) => {
            const effectiveRate = this.getEffectiveArrivalRate(dir);
            const interval = 60 / Math.max(3, effectiveRate);

            this.spawnTimers[dir] += dt;
            if (this.spawnTimers[dir] >= interval) {
                // Add subtle organic jitter so arrivals aren't rigidly metronomic
                this.spawnTimers[dir] = -interval * (Math.random() * 0.25 - 0.12);

                const lane = Math.random() > 0.5 ? 0 : 1;
                // Check if spawn entrance in this lane is clear
                const isSpawnBlocked = this.vehicles.some((v) => {
                    if (v.origin !== dir || v.lane !== lane) return false;
                    if (dir === 'north') return v.y < 38;
                    if (dir === 'south') return v.y > CANVAS_HEIGHT - 38;
                    if (dir === 'west') return v.x < 38;
                    return v.x > CANVAS_WIDTH - 38;
                });

                if (!isSpawnBlocked) {
                    const v = this.createVehicle(this.pickVehicleType(), dir, lane);
                    this.vehicles.push(v);
                    this.metrics.totalVehiclesGenerated++;
                }
            }
        });
    }

    private pickVehicleType(): VehicleType {
        const { car, bus, motorcycle, van } = this.config.vehicleMix;
        const total = Math.max(1, car + bus + motorcycle + van);
        const r = Math.random() * total;
        if (r < car) return 'car';
        if (r < car + bus) return 'bus';
        if (r < car + bus + motorcycle) return 'motorcycle';
        return 'van';
    }

    private createVehicle(
        type: VehicleType,
        origin: Direction,
        lane: number,
        emergencySubType?: EmergencyType
    ): Vehicle {
        const speedScale = Math.max(0.5, (this.config.vehicleSpeedKmh || 45) / 45);

        let length = 30;
        let width = 16;
        let targetSpeed = (82 + Math.random() * 14) * speedScale;
        let color = VEHICLE_COLORS[Math.floor(Math.random() * VEHICLE_COLORS.length)];

        if (type === 'bus') {
            length = 50;
            width = 20;
            targetSpeed = (64 + Math.random() * 8) * speedScale;
            color = '#eab308';
        } else if (type === 'motorcycle') {
            length = 18;
            width = 10;
            targetSpeed = (96 + Math.random() * 14) * speedScale;
            color = '#f97316';
        } else if (type === 'van') {
            length = 38;
            width = 18;
            targetSpeed = (74 + Math.random() * 10) * speedScale;
            color = '#64748b';
        } else if (type === 'emergency') {
            length = 42;
            width = 20;
            targetSpeed = 130 * Math.max(1, speedScale * 0.95);
            color =
                emergencySubType === 'fire_engine'
                    ? '#dc2626'
                    : emergencySubType === 'police'
                        ? '#1e293b'
                        : '#f8fafc';
        }

        const laneOffset = lane === 0 ? 22 : 56;
        let x = CENTER_X;
        let y = CENTER_Y;

        if (origin === 'north') {
            // Heading South (+y) on left half of vertical road
            x = CENTER_X - laneOffset;
            y = -length / 2;
        } else if (origin === 'south') {
            // Heading North (-y) on right half of vertical road
            x = CENTER_X + laneOffset;
            y = CANVAS_HEIGHT + length / 2;
        } else if (origin === 'west') {
            // Heading East (+x) on bottom half of horizontal road
            x = -length / 2;
            y = CENTER_Y + laneOffset;
        } else {
            // Heading West (-x) on top half of horizontal road
            x = CANVAS_WIDTH + length / 2;
            y = CENTER_Y - laneOffset;
        }

        const distToStop = this.computeDistanceToStopLine(origin, x, y, length);

        return {
            id: `v_${this.vehicleIdCounter++}`,
            type,
            emergencySubType,
            origin,
            lane,
            speed: targetSpeed * 0.85,
            targetSpeed,
            length,
            width,
            color,
            x,
            y,
            distanceTravelled: 0,
            distanceToStopLine: distToStop,
            waitingTime: 0,
            totalTimeInSimulation: 0,
            hasPassedStopLine: false,
            hasClearedIntersection: false,
            isEmergency: type === 'emergency',
            sirenState: 0,
        };
    }

    private computeDistanceToStopLine(
        origin: Direction,
        x: number,
        y: number,
        length: number
    ): number {
        if (origin === 'north') return STOP_LINES.north - (y + length / 2);
        if (origin === 'south') return y - length / 2 - STOP_LINES.south;
        if (origin === 'west') return STOP_LINES.west - (x + length / 2);
        return x - length / 2 - STOP_LINES.east;
    }

    private updateVehicles(dt: number) {
        const MAX_ACCEL = 115;
        const MAX_DECEL = 175;

