package com.smarttraffic.analytics.dto;

public record BenchmarkSummaryResponse(
        String intersectionCode,
        String intersectionName,
        long fixedRunCount,
        long adaptiveRunCount,
        double fixedAvgWaitSeconds,
        double adaptiveAvgWaitSeconds,
        double waitReductionPercent
) {
}
