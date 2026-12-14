package com.smarttraffic.telemetry.dto;

import java.util.Map;

public record RecommendationResponse(
        String intersectionCode,
        double northSouthDemand,
        double eastWestDemand,
        String recommendedPhase,
        Map<String, Object> intersectionAllocation,
        boolean forwardedToIntersection
) {}
