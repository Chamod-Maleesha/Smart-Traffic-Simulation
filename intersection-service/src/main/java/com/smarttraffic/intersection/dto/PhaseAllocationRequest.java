package com.smarttraffic.intersection.dto;

import jakarta.validation.constraints.DecimalMin;

public record PhaseAllocationRequest(
        @DecimalMin(value = "0.0", message = "northSouthDemand must be non-negative")
        double northSouthDemand,

        @DecimalMin(value = "0.0", message = "eastWestDemand must be non-negative")
        double eastWestDemand
) {
}
