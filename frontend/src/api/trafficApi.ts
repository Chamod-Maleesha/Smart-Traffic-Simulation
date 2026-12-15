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

async function safeFetch<T>(path: string, init?: RequestInit): Promise<T | null> {
    try {
        const res = await fetch(`${GATEWAY_BASE_URL}${path}`, {
            headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
            ...init,
        });
        if (!res.ok) return null;
        if (res.status === 204) return null;
        return (await res.json()) as T;
    } catch {
        // Backend gateway offline: caller falls back to local simulation state
        return null;
    }
}

export async function ensureDefaultIntersection(mode: ControlMode): Promise<boolean> {
    const existing = await safeFetch(`/intersections/${DEFAULT_INTERSECTION_CODE}`);
    if (existing) return true;

    const created = await safeFetch('/intersections', {
        method: 'POST',
        body: JSON.stringify({
            code: DEFAULT_INTERSECTION_CODE,
            name: 'Main 4-Way Smart Intersection',
            controlMode: mode.toUpperCase(),
            minGreenSeconds: 8,
            maxGreenSeconds: 45,
        }),
    });
    return created !== null;
}

export async function syncControlMode(mode: ControlMode): Promise<void> {
    await safeFetch(
        `/intersections/${DEFAULT_INTERSECTION_CODE}/mode?mode=${mode.toUpperCase()}`,
        { method: 'PATCH' }
    );
}

export async function syncManualPhaseSwitch(): Promise<void> {
    await safeFetch(`/intersections/${DEFAULT_INTERSECTION_CODE}/phase/switch`, {
        method: 'POST',
    });
}

export async function syncEmergencyPreemption(active: boolean): Promise<void> {
    await safeFetch(
        `/intersections/${DEFAULT_INTERSECTION_CODE}/emergency?active=${active}`,
        { method: 'PATCH' }
    );
}

export async function archiveRunToBackend(run: HistoricalRun): Promise<void> {
    await safeFetch('/analytics/runs', {
        method: 'POST',
        body: JSON.stringify({
            intersectionCode: DEFAULT_INTERSECTION_CODE,
            controlMode: run.controlMode.toUpperCase(),
            scenario: run.scenario,
            durationSeconds: Math.max(1, run.durationSeconds),
            totalThroughput: run.totalThroughput,
            avgWaitTimeSeconds: run.avgWaitTime,
            maxWaitTimeSeconds: run.maxWaitTime,
            maxQueueLength: run.maxQueueLength,
            fairnessIndex: run.fairnessIndex,
        }),
    });
}

export async function ingestDirectionalTelemetry(
    directionStates: Record<Direction, DirectionState>
): Promise<void> {
    const dirs: Direction[] = ['north', 'south', 'east', 'west'];
    await Promise.all(
        dirs.map((dir) => {
            const ds = directionStates[dir];
            const avgWait =
                ds.waitingVehiclesCount > 0
                    ? ds.totalWaitTimeAccumulated / ds.waitingVehiclesCount
                    : 0;

            return safeFetch('/telemetry', {
                method: 'POST',
                body: JSON.stringify({
                    intersectionCode: DEFAULT_INTERSECTION_CODE,
                    direction: dir.toUpperCase(),
                    sensorWorking: ds.sensorWorking,
                    waitingVehicles: ds.waitingVehiclesCount,
                    queueLengthMeters: ds.queueLengthMeters,
                    arrivalRatePerMin: ds.arrivalRatePerMin,
                    averageWaitSeconds: Math.round(avgWait * 10) / 10,
                }),
            });
        })
    );
}

export async function fetchRunsFromBackend(): Promise<BackendRunRecord[] | null> {
    return safeFetch<BackendRunRecord[]>(`/analytics/runs/${DEFAULT_INTERSECTION_CODE}`);
}

export async function fetchBenchmarkSummary(): Promise<BackendBenchmarkSummary | null> {
    return safeFetch<BackendBenchmarkSummary>(
        `/analytics/benchmark/${DEFAULT_INTERSECTION_CODE}`
    );
}

export interface BackendSignalRecommendation {
    intersectionCode: string;
    northSouthDemand: number;
    eastWestDemand: number;
    recommendedPhase: string;
    intersectionAllocation: {
        intersectionCode?: string;
        controlMode?: string;
        activePhase?: string;
        allocatedGreenSeconds?: number;
        status?: string;
        message?: string;
    } | null;
    forwardedToIntersection: boolean;
}

export async function requestSignalRecommendation(): Promise<BackendSignalRecommendation | null> {
    return safeFetch<BackendSignalRecommendation>(
        `/telemetry/${DEFAULT_INTERSECTION_CODE}/recommend-signal`,
        {
            method: 'POST',
        }
    );
}

export async function checkGatewayHealth(): Promise<boolean> {
    const res = await safeFetch<unknown[]>('/intersections');
    return res !== null;
}

export function getBackendCsvExportUrl(): string {
    return `${GATEWAY_BASE_URL}/analytics/runs/${DEFAULT_INTERSECTION_CODE}/export`;
}
