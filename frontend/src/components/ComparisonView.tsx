import React, { useState } from 'react';
import {
    BenchmarkComparison,
    LivePerformanceMetrics,
    SimulationConfig,
    TrafficScenario,
} from '../types/traffic';
import {
    BackendBenchmarkSummary,
    fetchBenchmarkSummary,
    requestSignalRecommendation,
} from '../api/trafficApi';
import {
    Scale,
    Play,
    RotateCcw,
    CheckCircle,
    TrendingUp,
    TrendingDown,
    Clock,
    Car,
    ShieldCheck,
    AlertCircle,
} from 'lucide-react';

interface ComparisonViewProps {
    currentMetrics: LivePerformanceMetrics;
    config: SimulationConfig;
    onRunAutomatedBenchmark?: (scenario: TrafficScenario, duration: number) => void;
    isBenchmarking?: boolean;
    benchmarkProgress?: number;
    benchmarkResult?: BenchmarkComparison | null;
}

export const ComparisonView: React.FC<ComparisonViewProps> = ({
                                                                  currentMetrics,
                                                                  config,
                                                                  onRunAutomatedBenchmark,
                                                                  isBenchmarking = false,
                                                                  benchmarkProgress = 0,
                                                                  benchmarkResult = null,
                                                              }) => {
    const [selectedScenario, setSelectedScenario] = useState<TrafficScenario>('uneven');
    const [selectedDuration, setSelectedDuration] = useState<number>(60); // 60s benchmark
    const [backendSummary, setBackendSummary] = useState<BackendBenchmarkSummary | null>(null);
    const [backendRec, setBackendRec] = useState<string | null>(null);
    const [backendStatusMsg, setBackendStatusMsg] = useState<string | null>(null);

    const handleQueryBackend = async () => {
        setBackendStatusMsg('Querying API Gateway...');
        const [summary, rec] = await Promise.all([
            fetchBenchmarkSummary(),
            requestSignalRecommendation(),
        ]);
        if (!summary && !rec) {
            setBackendStatusMsg('API Gateway offline (start Spring Boot services on port 8080 to query live DB).');
            return;
        }
        setBackendSummary(summary);
        setBackendRec(
            rec
                ? `${rec.controlMode} (${rec.activePhase}) -> ${rec.allocatedGreenSeconds}s green`
                : null
        );
        setBackendStatusMsg(null);
    };

