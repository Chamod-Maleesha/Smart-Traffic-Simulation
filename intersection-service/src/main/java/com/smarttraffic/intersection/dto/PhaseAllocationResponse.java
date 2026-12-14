package com.smarttraffic.intersection.dto;

import com.smarttraffic.intersection.model.ControlMode;
import com.smarttraffic.intersection.model.PhaseGroup;

public record PhaseAllocationResponse(
        String intersectionCode,
        ControlMode controlMode,
        PhaseGroup activePhase,
        int allocatedGreenSeconds
) {
}
