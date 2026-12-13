import { ControlMode, Direction, DirectionState, HistoricalRun } from '../types/traffic';

const GATEWAY_BASE_URL =
    import.meta.env.VITE_API_GATEWAY_URL || 'http://localhost:8080/api/v1';

export const DEFAULT_INTERSECTION_CODE = 'INT-01';

export interface BackendRunRecord {
    id: number;
    intersectionCode: string;
    controlMode: string;
    scenario: string;
    durationSeconds: number;
    totalThroughput: number;
    avgWaitTimeSeconds: number;
    maxWaitTimeSeconds: number;
    maxQueueLength: number;
    fairnessIndex: number;
    efficiencyScore: number;
    createdAt: string;
}

export interface BackendBenchmarkSummary {
    intersectionCode: string;
    intersectionName: string;
    fixedRunCount: number;
    adaptiveRunCount: number;
    fixedAvgWaitSeconds: number;
    adaptiveAvgWaitSeconds: number;
    waitReductionPercent: number;
}

