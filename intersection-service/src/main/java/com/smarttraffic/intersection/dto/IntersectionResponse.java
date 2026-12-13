package com.smarttraffic.intersection.dto;

import com.smarttraffic.intersection.model.ControlMode;
import com.smarttraffic.intersection.model.Intersection;
import com.smarttraffic.intersection.model.PhaseGroup;
import java.time.Instant;

public record IntersectionResponse(
        Long id,
        String code,
        String name,
        ControlMode controlMode,
        PhaseGroup activePhase,
        int minGreenSeconds,
        int maxGreenSeconds,
        double yellowSeconds,
        double allRedSeconds,
        boolean emergencyPreemptionActive,
        String summary,
        Instant updatedAt
) {
    public static IntersectionResponse from(Intersection entity) {
        return new IntersectionResponse(
                entity.getId(),
                entity.getCode(),
                entity.getName(),
                entity.getControlMode(),
                entity.getActivePhase(),
                entity.getMinGreenSeconds(),
                entity.getMaxGreenSeconds(),
                entity.getYellowSeconds(),
                entity.getAllRedSeconds(),
                entity.isEmergencyPreemptionActive(),
                entity.getComponentSummary(),
                entity.getUpdatedAt()
        );
    }
}
