package com.smarttraffic.roadservice.dto;

import com.smarttraffic.roadservice.model.Direction;

import java.util.List;
import java.util.Map;

public record AdvanceRoadResponse(
        List<Long> releasedVehicleIds,
        Map<Direction, Long> queueLengths,
        long totalWaitingVehicles
) {
}

