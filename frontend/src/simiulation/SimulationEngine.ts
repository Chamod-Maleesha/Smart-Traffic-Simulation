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

