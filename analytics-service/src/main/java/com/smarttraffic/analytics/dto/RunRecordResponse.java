package com.smarttraffic.analytics.dto;

import com.smarttraffic.analytics.model.SimulationRunRecord;
import java.time.Instant;

public record RunRecordResponse(
        Long id,
        String intersectionCode,
        String controlMode,
        String scenario,
        int durationSeconds,
        int totalThroughput,
        double avgWaitTimeSeconds,
        double maxWaitTimeSeconds,
        int maxQueueLength,
        double fairnessIndex,
        double efficiencyScore,
        Instant createdAt
) {
    public static RunRecordResponse from(SimulationRunRecord entity) {
        return new RunRecordResponse(
                entity.getId(),
                entity.getIntersectionCode(),
                entity.getControlMode(),
                entity.getScenario(),
                entity.getDurationSeconds(),
                entity.getTotalThroughput(),
                entity.getAvgWaitTimeSeconds(),
                entity.getMaxWaitTimeSeconds(),
                entity.getMaxQueueLength(),
                entity.getFairnessIndex(),
                entity.computeEfficiencyScore(),
                entity.getCreatedAt()
        );
    }
}
