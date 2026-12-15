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

const createSeededRng = (seed: number): () => number => {
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
};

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
    private completedWaitTimeSum = 0;
    private completedVehicleCount = 0;
    private rng: () => number;

    constructor(config: SimulationConfig, seed?: number) {
        this.config = config;
        this.rng = seed !== undefined ? createSeededRng(seed) : Math.random;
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
        this.completedWaitTimeSum = 0;
        this.completedVehicleCount = 0;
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
                this.spawnTimers[dir] = -interval * (this.rng() * 0.25 - 0.12);

                const lane = this.rng() > 0.5 ? 0 : 1;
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
        const r = this.rng() * total;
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
        let targetSpeed = (82 + this.rng() * 14) * speedScale;
        let color = VEHICLE_COLORS[Math.floor(this.rng() * VEHICLE_COLORS.length)];

        if (type === 'bus') {
            length = 50;
            width = 20;
            targetSpeed = (64 + this.rng() * 8) * speedScale;
            color = '#eab308';
        } else if (type === 'motorcycle') {
            length = 18;
            width = 10;
            targetSpeed = (96 + this.rng() * 14) * speedScale;
            color = '#f97316';
        } else if (type === 'van') {
            length = 38;
            width = 18;
            targetSpeed = (74 + this.rng() * 10) * speedScale;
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

        // Group vehicles by (origin, lane) and sort front-to-back
        const laneGroups: Record<string, Vehicle[]> = {};
        this.vehicles.forEach((v) => {
            const key = `${v.origin}_${v.lane}`;
            if (!laneGroups[key]) laneGroups[key] = [];
            laneGroups[key].push(v);
        });

        Object.keys(laneGroups).forEach((key) => {
            laneGroups[key].sort((a, b) => {
                if (a.origin === 'north') return b.y - a.y;
                if (a.origin === 'south') return a.y - b.y;
                if (a.origin === 'west') return b.x - a.x;
                return a.x - b.x;
            });
        });

        const completedIds = new Set<string>();

        this.vehicles.forEach((vehicle) => {
            vehicle.totalTimeInSimulation += dt;

            if (vehicle.isEmergency) {
                vehicle.sirenState = ((vehicle.sirenState || 0) + dt * 8) % (Math.PI * 2);
            }

            const distToStop = this.computeDistanceToStopLine(
                vehicle.origin,
                vehicle.x,
                vehicle.y,
                vehicle.length
            );
            vehicle.distanceToStopLine = distToStop;

            if (!vehicle.hasPassedStopLine && distToStop < -4) {
                vehicle.hasPassedStopLine = true;
            }

            if (!vehicle.hasClearedIntersection) {
                const cleared =
                    (vehicle.origin === 'north' && vehicle.y - vehicle.length / 2 > STOP_LINES.south) ||
                    (vehicle.origin === 'south' && vehicle.y + vehicle.length / 2 < STOP_LINES.north) ||
                    (vehicle.origin === 'west' && vehicle.x - vehicle.length / 2 > STOP_LINES.east) ||
                    (vehicle.origin === 'east' && vehicle.x + vehicle.length / 2 < STOP_LINES.west);

                if (cleared) {
                    vehicle.hasClearedIntersection = true;
                    this.directionStates[vehicle.origin].totalPassedVehicles++;
                    this.metrics.totalThroughput++;
                    this.recentCompletions.push(this.simulationClock);
                }
            }

            const group = laneGroups[`${vehicle.origin}_${vehicle.lane}`];
            const idx = group.indexOf(vehicle);
            const leadVehicle = idx > 0 ? group[idx - 1] : null;

            let desiredSpeed = vehicle.targetSpeed;
            const signal = this.directionStates[vehicle.origin].signal;

            // 1. Traffic Signal Stop Rule (never run a red light)
            if (!vehicle.hasPassedStopLine) {
                if (signal === 'red') {
                    const targetStopDist = Math.max(0, distToStop - 8);
                    if (targetStopDist < 180) {
                        const maxSafeSpeed = Math.sqrt(Math.max(0, 2 * MAX_DECEL * targetStopDist));
                        desiredSpeed = Math.min(desiredSpeed, maxSafeSpeed);
                    }
                } else if (signal === 'yellow') {
                    const brakingDist = (vehicle.speed * vehicle.speed) / (2 * MAX_DECEL);
                    if (distToStop > brakingDist + 14) {
                        const targetStopDist = Math.max(0, distToStop - 8);
                        const maxSafeSpeed = Math.sqrt(Math.max(0, 2 * MAX_DECEL * targetStopDist));
                        desiredSpeed = Math.min(desiredSpeed, maxSafeSpeed);
                    }
                }
            }

            // 2. Car-Following Safety Rule (prevent overlaps and rear-end collisions)
            if (leadVehicle) {
                let gap = 0;
                if (vehicle.origin === 'north') {
                    gap = leadVehicle.y - leadVehicle.length / 2 - (vehicle.y + vehicle.length / 2);
                } else if (vehicle.origin === 'south') {
                    gap = vehicle.y - vehicle.length / 2 - (leadVehicle.y + leadVehicle.length / 2);
                } else if (vehicle.origin === 'west') {
                    gap = leadVehicle.x - leadVehicle.length / 2 - (vehicle.x + vehicle.length / 2);
                } else {
                    gap = vehicle.x - vehicle.length / 2 - (leadVehicle.x + leadVehicle.length / 2);
                }

                const safeBumper = 11;
                const desiredHeadwayDist = safeBumper + vehicle.speed * 0.72;
                if (gap < desiredHeadwayDist) {
                    if (gap <= safeBumper) {
                        desiredSpeed = 0;
                    } else {
                        const ratio = (gap - safeBumper) / (desiredHeadwayDist - safeBumper);
                        desiredSpeed = Math.min(desiredSpeed, Math.max(0, leadVehicle.speed * ratio + 6 * ratio));
                    }
                }
            }

            // 3. Smooth Acceleration / Braking Integration
            if (vehicle.speed < desiredSpeed) {
                vehicle.speed = Math.min(desiredSpeed, vehicle.speed + MAX_ACCEL * dt);
            } else if (vehicle.speed > desiredSpeed) {
                vehicle.speed = Math.max(desiredSpeed, vehicle.speed - MAX_DECEL * dt);
            }

            // Hard safety stop right behind stop line on red if creeping
            if (!vehicle.hasPassedStopLine && signal === 'red' && distToStop <= 6) {
                vehicle.speed = 0;
            }

            // 4. Advance Coordinates
            const move = vehicle.speed * dt;
            vehicle.distanceTravelled += move;

            if (vehicle.origin === 'north') vehicle.y += move;
            else if (vehicle.origin === 'south') vehicle.y -= move;
            else if (vehicle.origin === 'west') vehicle.x += move;
            else vehicle.x -= move;

            // Track waiting time when queued/stopped before stop line
            if (!vehicle.hasPassedStopLine && vehicle.speed < 4) {
                vehicle.waitingTime += dt;
                this.metrics.totalDelaySeconds += dt;
            }

            // Check exit boundaries
            if (
                (vehicle.origin === 'north' && vehicle.y > CANVAS_HEIGHT + 60) ||
                (vehicle.origin === 'south' && vehicle.y < -60) ||
                (vehicle.origin === 'west' && vehicle.x > CANVAS_WIDTH + 60) ||
                (vehicle.origin === 'east' && vehicle.x < -60)
            ) {
                completedIds.add(vehicle.id);
                this.completedWaitTimeSum += vehicle.waitingTime;
                this.completedVehicleCount++;
            }
        });

        if (completedIds.size > 0) {
            this.vehicles = this.vehicles.filter((v) => !completedIds.has(v.id));
        }

        // Update active emergency flag
        const activeEmerg = this.vehicles.find(
            (v) => v.isEmergency && !v.hasClearedIntersection
        );
        if (activeEmerg) {
            this.metrics.emergencyActive = true;
            this.metrics.emergencyDirection = activeEmerg.origin;
        } else {
            this.metrics.emergencyActive = false;
            this.metrics.emergencyDirection = null;
            this.controller.clearEmergency();
        }
    }

    private updateSensorAndQueueMeasurements() {
        (['north', 'south', 'east', 'west'] as Direction[]).forEach((dir) => {
            const state = this.directionStates[dir];
            const approaching = this.vehicles.filter(
                (v) => v.origin === dir && !v.hasPassedStopLine
            );

            const waiting = approaching.filter((v) => v.speed < 4);
            state.waitingVehiclesCount = waiting.length;
            state.totalWaitTimeAccumulated = approaching.reduce(
                (sum, v) => sum + v.waitingTime,
                0
            );

            // Queue physical length in meters (1 px = 0.25 m)
            let maxQ = 0;
            waiting.forEach((v) => {
                const qM = Math.max(0, v.distanceToStopLine * 0.25);
                if (qM > maxQ) maxQ = qM;
            });
            state.queueLengthMeters = Math.round(maxQ * 10) / 10;

            // Inductive loop / vision detection zone: 10px to 170px before stop line
            const inSensorZone = approaching.filter(
                (v) => v.distanceToStopLine >= 6 && v.distanceToStopLine <= 170
            );

            if (state.sensorWorking && this.config.enableSensors) {
                state.sensorDetectedCount = inSensorZone.length;
                state.sensorOccupancy = inSensorZone.length > 0;
                state.estimatedDensity = Math.min(100, Math.round((inSensorZone.length / 8) * 100));
            } else {
                state.sensorDetectedCount = 0;
                state.sensorOccupancy = false;
                state.estimatedDensity = 0;
            }
        });
    }

    private updateAggregatedMetrics(dt: number) {
        this.metrics.currentActiveVehicles = this.vehicles.length;

        const activeWaitSum = this.vehicles.reduce((sum, v) => sum + v.waitingTime, 0);
        const totalVehicles = this.completedVehicleCount + this.vehicles.length;
        this.metrics.averageWaitTime =
            totalVehicles > 0
                ? Math.round(((this.completedWaitTimeSum + activeWaitSum) / totalVehicles) * 10) / 10
                : 0;

        if (this.vehicles.length > 0) {
            const peakNow = Math.max(...this.vehicles.map((v) => v.waitingTime));
            if (peakNow > this.metrics.maxWaitTime) {
                this.metrics.maxWaitTime = Math.round(peakNow * 10) / 10;
            }
        }

        const totalWaiting = (['north', 'south', 'east', 'west'] as Direction[]).reduce(
            (sum, d) => sum + this.directionStates[d].waitingVehiclesCount,
            0
        );
        const maxDirQueue = Math.max(
            ...(['north', 'south', 'east', 'west'] as Direction[]).map(
                (d) => this.directionStates[d].waitingVehiclesCount
            )
        );
        this.metrics.averageQueueLength = Math.round((totalWaiting / 4) * 10) / 10;
        if (maxDirQueue > this.metrics.maxQueueLength) {
            this.metrics.maxQueueLength = maxDirQueue;
        }

        this.metrics.estimatedFuelWastedLiters =
            Math.round(this.metrics.totalDelaySeconds * 0.000166 * 100) / 100;

        // Jain's Fairness Index across directional throughput ratios
        const ratios = (['north', 'south', 'east', 'west'] as Direction[]).map((d) => {
            const st = this.directionStates[d];
            return (st.totalPassedVehicles + 1) / Math.max(5, st.arrivalRatePerMin);
        });
        const sumR = ratios.reduce((a, b) => a + b, 0);
        const sumSq = ratios.reduce((a, b) => a + b * b, 0);
        this.metrics.directionalFairnessIndex =
            sumSq > 0 ? Math.round(((sumR * sumR) / (4 * sumSq)) * 100) / 100 : 1.0;

        const now = this.simulationClock;
        this.recentCompletions = this.recentCompletions.filter((t) => now - t <= 60);
        this.metrics.throughputPerMinute = this.recentCompletions.length;

        // Sample 1Hz time-series data for Chart.js
        this.timeSeriesIntervalCounter += dt;
        if (this.timeSeriesIntervalCounter >= 1.0) {
            this.timeSeriesIntervalCounter = 0;
            this.timeSeriesHistory.push({
                time: Math.round(this.simulationClock),
                queueNorth: this.directionStates.north.waitingVehiclesCount,
                queueSouth: this.directionStates.south.waitingVehiclesCount,
                queueEast: this.directionStates.east.waitingVehiclesCount,
                queueWest: this.directionStates.west.waitingVehiclesCount,
                avgWaitTime: this.metrics.averageWaitTime,
                throughput: this.metrics.totalThroughput,
                activeDirection: this.metrics.activePhaseGroup,
                northGreenTime: this.directionStates.north.signal === 'green' ? 1 : 0,
                eastGreenTime: this.directionStates.east.signal === 'green' ? 1 : 0,
            });

            if (this.timeSeriesHistory.length > 200) {
                this.timeSeriesHistory.shift();
            }
        }
    }
}
