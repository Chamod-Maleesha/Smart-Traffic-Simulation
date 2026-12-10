package com.smarttraffic.road.dto;

import com.smarttraffic.road.model.Direction;

import java.util.Map;

public record RoadStateResponse(

        Map<Direction, Long> queueLengths,

        long totalWaitingVehicles

) {
}