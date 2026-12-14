import {
    ControlMode,
    Direction,
    DirectionState,
    LivePerformanceMetrics,
    SignalColor,
    SimulationConfig,
    Vehicle,
} from '../types/traffic';

export type PhaseGroup = 'north_south' | 'east_west' | 'clearance';
export type ClearanceTarget = 'north_south' | 'east_west' | 'emergency_target';

export class TrafficController {
    private config: SimulationConfig;
    private currentPhase: 'north_south' | 'east_west';
    private phaseState: 'green' | 'yellow' | 'all_red';
    private stateTimer: number = 0; // seconds spent in current signal sub-phase
    private scheduledGreenDuration: number = 25; // seconds
    private lastPhaseSwitchTime: number = 0;
    private emergencyDirectionTarget: Direction | null = null;
    private emergencyPhasePending: boolean = false;
    private totalPhaseSwitches: number = 0;

    constructor(config: SimulationConfig) {
        this.config = config;
        this.currentPhase = 'north_south';
        this.phaseState = 'green';
        this.stateTimer = 0;
        this.scheduledGreenDuration = config.fixedGreenTime.northSouth;
    }

    public updateConfig(newConfig: SimulationConfig) {
        this.config = newConfig;
    }

    public reset() {
        this.currentPhase = 'north_south';
        this.phaseState = 'green';
        this.stateTimer = 0;
        this.scheduledGreenDuration = this.config.fixedGreenTime.northSouth;
        this.lastPhaseSwitchTime = 0;
        this.emergencyDirectionTarget = null;
        this.emergencyPhasePending = false;
        this.totalPhaseSwitches = 0;
    }

    public triggerEmergency(direction: Direction) {
        this.emergencyDirectionTarget = direction;
        this.emergencyPhasePending = true;
    }

    public clearEmergency() {
        this.emergencyDirectionTarget = null;
        this.emergencyPhasePending = false;
    }

    public requestManualPhaseSwitch() {
        if (this.emergencyPhasePending) return;
        if (this.phaseState === 'green') {
            this.phaseState = 'yellow';
            this.stateTimer = 0;
            this.scheduledGreenDuration = this.config.yellowTime;
        }
    }

    public step(
        dt: number, // delta time in simulation seconds
        directionStates: Record<Direction, DirectionState>,
        activeVehicles: Vehicle[],
        metrics: LivePerformanceMetrics
    ): {
        signals: Record<Direction, SignalColor>;
        currentPhaseGroup: PhaseGroup;
        phaseRemainingTime: number;
    } {
        this.stateTimer += dt;

        // Update starvation times for non-green directions
        (['north', 'south', 'east', 'west'] as Direction[]).forEach((d) => {
            if (directionStates[d].signal === 'green') {
                directionStates[d].timeSinceLastGreen = 0;
            } else {
                directionStates[d].timeSinceLastGreen += dt;
            }
        });

        // Check emergency override
        const hasEmergency = activeVehicles.some((v) => v.isEmergency && !v.hasClearedIntersection);
        if (hasEmergency) {
            const emergencyVeh = activeVehicles.find((v) => v.isEmergency && !v.hasClearedIntersection);
            if (emergencyVeh) {
                this.emergencyDirectionTarget = emergencyVeh.origin;
                this.emergencyPhasePending = true;
            }
        } else if (this.emergencyPhasePending && !this.emergencyDirectionTarget) {
            this.emergencyPhasePending = false;
        }

        // Determine signals based on current phase and phaseState
        if (this.config.controlMode === 'fixed') {
            this.handleFixedMode(dt, directionStates);
        } else {
            this.handleAdaptiveMode(dt, directionStates, activeVehicles);
        }

        const signals = this.calculateSignals();

        const currentPhaseGroup: PhaseGroup =
            this.phaseState === 'green'
                ? this.currentPhase
                : 'clearance';

        const remainingTime = Math.max(0, this.scheduledGreenDuration - this.stateTimer);

        metrics.phaseChangeCount = this.totalPhaseSwitches;
        metrics.activePhaseGroup = currentPhaseGroup;

        return {
            signals,
            currentPhaseGroup,
            phaseRemainingTime: remainingTime,
        };
    }

    private handleFixedMode(dt: number, directionStates: Record<Direction, DirectionState>) {
        // Standard Fixed Signal Cycle:
        // Green -> Yellow -> All-Red -> Switch Direction -> Green ...
        const yellowDuration = this.config.yellowTime;
        const allRedDuration = this.config.allRedTime;

        // If emergency priority is active, interrupt fixed schedule safely
        if (this.emergencyPhasePending && this.emergencyDirectionTarget) {
            this.handleEmergencyPreemption();
            return;
        }

        if (this.phaseState === 'green') {
            const targetGreen =
                this.currentPhase === 'north_south'
                    ? this.config.fixedGreenTime.northSouth
                    : this.config.fixedGreenTime.eastWest;
            this.scheduledGreenDuration = targetGreen;

            if (this.stateTimer >= targetGreen) {
                this.phaseState = 'yellow';
                this.stateTimer = 0;
                this.scheduledGreenDuration = yellowDuration;
            }
        } else if (this.phaseState === 'yellow') {
            if (this.stateTimer >= yellowDuration) {
                this.phaseState = 'all_red';
                this.stateTimer = 0;
                this.scheduledGreenDuration = allRedDuration;
            }
        } else if (this.phaseState === 'all_red') {
            if (this.stateTimer >= allRedDuration) {
                // Switch phase group
                this.currentPhase = this.currentPhase === 'north_south' ? 'east_west' : 'north_south';
                this.phaseState = 'green';
                this.stateTimer = 0;
                this.totalPhaseSwitches++;
                this.scheduledGreenDuration =
                    this.currentPhase === 'north_south'
                        ? this.config.fixedGreenTime.northSouth
                        : this.config.fixedGreenTime.eastWest;
            }
        }
    }

    private handleAdaptiveMode(
        dt: number,
        directionStates: Record<Direction, DirectionState>,
        activeVehicles: Vehicle[]
    ) {
        const yellowDuration = this.config.yellowTime;
        const allRedDuration = this.config.allRedTime;

        // Emergency Preemption logic takes highest priority
        if (this.emergencyPhasePending && this.emergencyDirectionTarget) {
            this.handleEmergencyPreemption();
            return;
        }

        // Calculate Traffic Demand Scores for each direction
        this.calculateDemandScores(directionStates);

        const nsDemand = directionStates.north.demandScore + directionStates.south.demandScore;
        const ewDemand = directionStates.east.demandScore + directionStates.west.demandScore;

        const currentDemand = this.currentPhase === 'north_south' ? nsDemand : ewDemand;
        const opposingDemand = this.currentPhase === 'north_south' ? ewDemand : nsDemand;

        // Starvation check: Has any opposing direction exceeded max wait threshold?
        const opposingStarving =
            this.currentPhase === 'north_south'
                ? directionStates.east.timeSinceLastGreen > this.config.maxWaitThreshold ||
                directionStates.west.timeSinceLastGreen > this.config.maxWaitThreshold
                : directionStates.north.timeSinceLastGreen > this.config.maxWaitThreshold ||
                directionStates.south.timeSinceLastGreen > this.config.maxWaitThreshold;

        if (this.phaseState === 'green') {
            // Must respect minimum green time
            const minGreen = this.config.minGreenTime;
            const maxGreen = this.config.maxGreenTime;

            // Check if current green approach is empty or has gapped out
            const currentActiveVehiclesWaiting =
                this.currentPhase === 'north_south'
                    ? directionStates.north.waitingVehiclesCount + directionStates.south.waitingVehiclesCount
                    : directionStates.east.waitingVehiclesCount + directionStates.west.waitingVehiclesCount;

            const currentQueueLength =
                this.currentPhase === 'north_south'
                    ? directionStates.north.queueLengthMeters + directionStates.south.queueLengthMeters
                    : directionStates.east.queueLengthMeters + directionStates.west.queueLengthMeters;

            // Dynamic Green Extension decision:
            let shouldTerminateGreen = false;

            // Condition 1: Hit absolute max green time
            if (this.stateTimer >= maxGreen) {
                shouldTerminateGreen = true;
            }
            // Condition 2: Min green satisfied, and opposing queue is starving
            else if (this.stateTimer >= minGreen && opposingStarving) {
                shouldTerminateGreen = true;
            }
            // Condition 3: Min green satisfied, and current direction queue discharged (gap out)
            else if (this.stateTimer >= minGreen && currentActiveVehiclesWaiting === 0 && currentQueueLength < 10) {
                // If opposing has any waiting vehicles, switch now!
                const opposingWaiting =
                    this.currentPhase === 'north_south'
                        ? directionStates.east.waitingVehiclesCount + directionStates.west.waitingVehiclesCount
                        : directionStates.north.waitingVehiclesCount + directionStates.south.waitingVehiclesCount;

                if (opposingWaiting > 0 || opposingDemand > currentDemand) {
                    shouldTerminateGreen = true;
                }
            }
            // Condition 4: Opposing demand significantly dominates and min green is met
            else if (
                this.stateTimer >= minGreen &&
                this.stateTimer >= 15 &&
                opposingDemand > currentDemand * 1.8 &&
                opposingDemand > 25
            ) {
                shouldTerminateGreen = true;
            }

            // Dynamically estimate current green duration for countdown display
            const dynamicEstimatedGreen = Math.min(
                maxGreen,
                Math.max(
                    minGreen,
                    Math.round(minGreen + (currentDemand / Math.max(1, currentDemand + opposingDemand)) * (maxGreen - minGreen))
                )
            );
            this.scheduledGreenDuration = Math.max(this.stateTimer, dynamicEstimatedGreen);

            if (shouldTerminateGreen) {
                this.phaseState = 'yellow';
                this.stateTimer = 0;
                this.scheduledGreenDuration = yellowDuration;
            }
        } else if (this.phaseState === 'yellow') {
            if (this.stateTimer >= yellowDuration) {
                this.phaseState = 'all_red';
                this.stateTimer = 0;
                this.scheduledGreenDuration = allRedDuration;
            }
        } else if (this.phaseState === 'all_red') {
            if (this.stateTimer >= allRedDuration) {
                // Switch phase to opposing group
                this.currentPhase = this.currentPhase === 'north_south' ? 'east_west' : 'north_south';
                this.phaseState = 'green';
                this.stateTimer = 0;
                this.totalPhaseSwitches++;
                this.scheduledGreenDuration = this.config.minGreenTime;
            }
        }
    }

    private handleEmergencyPreemption() {
        if (!this.emergencyDirectionTarget) return;

        const targetIsNS =
            this.emergencyDirectionTarget === 'north' || this.emergencyDirectionTarget === 'south';
        const emergencyPhase: 'north_south' | 'east_west' = targetIsNS ? 'north_south' : 'east_west';

        // If already in target green phase, extend it!
        if (this.currentPhase === emergencyPhase && this.phaseState === 'green') {
            this.scheduledGreenDuration = 60; // hold green for emergency
            return;
        }

        // Otherwise, transition safely to yellow then all_red then emergency phase
        if (this.phaseState === 'green') {
            this.phaseState = 'yellow';
            this.stateTimer = 0;
            this.scheduledGreenDuration = this.config.yellowTime;
        } else if (this.phaseState === 'yellow' && this.stateTimer >= this.config.yellowTime) {
            this.phaseState = 'all_red';
            this.stateTimer = 0;
            this.scheduledGreenDuration = this.config.allRedTime;
        } else if (this.phaseState === 'all_red' && this.stateTimer >= this.config.allRedTime) {
            this.currentPhase = emergencyPhase;
            this.phaseState = 'green';
            this.stateTimer = 0;
            this.totalPhaseSwitches++;
            this.scheduledGreenDuration = 45;
        }
    }

    private calculateDemandScores(directionStates: Record<Direction, DirectionState>) {
        const { waitingCount, waitingTime, queueLength, arrivalRate, starvation } =
            this.config.adaptiveWeights;

        (['north', 'south', 'east', 'west'] as Direction[]).forEach((dir) => {
            const state = directionStates[dir];

            // If sensor is failed, fallback to estimated arrival rate model
            let effectiveWaitingCount = state.waitingVehiclesCount;
            let effectiveQueueLength = state.queueLengthMeters;

            if (!state.sensorWorking) {
                // Fallback model: estimate queue based on arrival rate and time since last green
                const estimatedArrivals = (state.arrivalRatePerMin / 60) * state.timeSinceLastGreen;
                effectiveWaitingCount = Math.max(1, Math.round(estimatedArrivals * 0.7));
                effectiveQueueLength = effectiveWaitingCount * 8; // approx 8 meters per vehicle queue
            }

            const avgWait = state.waitingVehiclesCount > 0
                ? state.totalWaitTimeAccumulated / state.waitingVehiclesCount
                : 0;

            // Demand Score formula:
            // Normalized weighted combination
            const score =
                effectiveWaitingCount * waitingCount * 2.0 +
                (avgWait / 5) * waitingTime * 1.5 +
                (effectiveQueueLength / 10) * queueLength * 1.2 +
                (state.arrivalRatePerMin / 10) * arrivalRate * 1.0 +
                (state.timeSinceLastGreen / 10) * starvation * 1.8;

            state.demandScore = Math.max(0, Math.round(score * 10) / 10);
        });
    }

    private calculateSignals(): Record<Direction, SignalColor> {
        const signals: Record<Direction, SignalColor> = {
            north: 'red',
            south: 'red',
            east: 'red',
            west: 'red',
        };

        if (this.phaseState === 'all_red') {
            return signals; // all red clearance interval
        }

        const activeColor: SignalColor = this.phaseState === 'green' ? 'green' : 'yellow';

        if (this.currentPhase === 'north_south') {
            signals.north = activeColor;
            signals.south = activeColor;
        } else {
            signals.east = activeColor;
            signals.west = activeColor;
        }

        return signals;
    }
}
