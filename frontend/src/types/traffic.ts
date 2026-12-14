export type Direction = 'north' | 'south' | 'east' | 'west';

export type SignalColor = 'red' | 'yellow' | 'green';

export type VehicleType = 'car' | 'bus' | 'motorcycle' | 'van' | 'emergency';

export type EmergencyType = 'ambulance' | 'fire_engine' | 'police';

export type ControlMode = 'adaptive' | 'fixed';

export type TrafficScenario =
    | 'low'
    | 'moderate'
    | 'heavy'
    | 'uneven'
    | 'rush_hour'
    | 'fluctuating'
    | 'emergency';

export interface Vehicle {
    id: string;
    type: VehicleType;
    emergencySubType?: EmergencyType;
    origin: Direction;
    lane: number; // 0: inner, 1: outer
    speed: number; // current speed px/s
    targetSpeed: number; // desired speed px/s
    length: number; // px length
    width: number; // px width
    color: string;
    x: number;
    y: number;
    distanceTravelled: number;
    distanceToStopLine: number;
    waitingTime: number; // total time stopped or speed < 4 px/s
    totalTimeInSimulation: number;
    hasPassedStopLine: boolean;
    hasClearedIntersection: boolean;
    isEmergency: boolean;
    sirenState?: number;
}

export interface DirectionState {
    direction: Direction;
    signal: SignalColor;
    currentPhaseTime: number; // seconds spent in current signal
    targetPhaseDuration: number; // scheduled seconds remaining/allocated
    waitingVehiclesCount: number;
    queueLengthMeters: number;
    estimatedDensity: number; // % occupancy / density
    demandScore: number;
    timeSinceLastGreen: number;
    sensorWorking: boolean;
    sensorDetectedCount: number;
    sensorOccupancy: boolean;
    arrivalRatePerMin: number; // configured veh/min
    totalPassedVehicles: number;
    totalWaitTimeAccumulated: number;
}

export type SensorType = 'inductive_loop' | 'ultrasonic' | 'camera_vision';

export interface SimulationConfig {
    controlMode: ControlMode;
    scenario: TrafficScenario;
    simulationSpeed: number; // 0.5, 1, 2, 5, 10
    vehicleSpeedKmh: number; // base vehicle cruise speed (25 - 70 km/h)
    simulationDuration: number; // 0 = continuous, or fixed seconds (60, 120, 180, 300)
    minGreenTime: number; // e.g. 8s
    maxGreenTime: number; // e.g. 45s
    yellowTime: number; // e.g. 3.5s
    allRedTime: number; // e.g. 2s
    fixedGreenTime: {
        northSouth: number;
        eastWest: number;
    };
    arrivalRates: Record<Direction, number>; // veh/min
    vehicleMix: {
        car: number; // percentages (sum to 100)
        bus: number;
        motorcycle: number;
        van: number;
    };
    adaptiveWeights: {
        waitingCount: number;
        waitingTime: number;
        queueLength: number;
        arrivalRate: number;
        starvation: number;
    };
    maxWaitThreshold: number; // seconds before starvation priority kicks in
    sensorType: SensorType;
    enableSensors: boolean;
}

export interface LivePerformanceMetrics {
    elapsedTime: number; // in simulation seconds
    totalVehiclesGenerated: number;
    totalThroughput: number;
    currentActiveVehicles: number;
    averageWaitTime: number; // seconds
    maxWaitTime: number;
    averageQueueLength: number; // vehicles
    maxQueueLength: number;
    totalDelaySeconds: number;
    estimatedFuelWastedLiters: number;
    phaseChangeCount: number;
    directionalFairnessIndex: number; // 0 to 1 (Jain's index)
    activePhaseGroup: 'north_south' | 'east_west' | 'clearance';
    emergencyActive: boolean;
    emergencyDirection: Direction | null;
    sensorFaultActive: boolean;
    throughputPerMinute: number;
}

export interface TimeSeriesPoint {
    time: number;
    queueNorth: number;
    queueSouth: number;
    queueEast: number;
    queueWest: number;
    avgWaitTime: number;
    throughput: number;
    activeDirection: string;
    northGreenTime?: number;
    eastGreenTime?: number;
}

export interface HistoricalRun {
    id: string;
    timestamp: string;
    scenario: string;
    controlMode: ControlMode;
    durationSeconds: number;
    totalThroughput: number;
    avgWaitTime: number;
    maxWaitTime: number;
    maxQueueLength: number;
    totalDelay: number;
    fairnessIndex: number;
    phaseChanges: number;
    config: SimulationConfig;
}

export interface BenchmarkComparison {
    baselineMode: 'fixed';
    comparisonMode: 'adaptive';
    duration: number;
    scenario: TrafficScenario;
    fixedMetrics: {
        avgWaitTime: number;
        maxWaitTime: number;
        maxQueueLength: number;
        totalThroughput: number;
        totalDelay: number;
        fairnessIndex: number;
        phaseChanges: number;
    };
    adaptiveMetrics: {
        avgWaitTime: number;
        maxWaitTime: number;
        maxQueueLength: number;
        totalThroughput: number;
        totalDelay: number;
        fairnessIndex: number;
        phaseChanges: number;
    };
    improvements: {
        avgWaitTime: number; // positive = better (lower wait)
        maxWaitTime: number;
        maxQueueLength: number;
        totalThroughput: number; // positive = better (higher throughput)
        totalDelay: number;
        fairnessIndex: number;
    };
}
