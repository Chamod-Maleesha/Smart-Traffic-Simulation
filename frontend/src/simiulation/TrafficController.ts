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

