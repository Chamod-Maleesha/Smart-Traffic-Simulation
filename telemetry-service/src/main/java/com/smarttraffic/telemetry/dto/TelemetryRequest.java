package com.smarttraffic.telemetry.dto;

import com.smarttraffic.telemetry.model.Direction;
import jakarta.validation.constraints.*;

public record TelemetryRequest(
        @NotBlank @Size(max = 32) String intersectionCode,
        @NotNull Direction direction,
        @NotNull Boolean sensorWorking,
        @Min(0) int waitingVehicles,
        @PositiveOrZero double queueLengthMeters,
        @PositiveOrZero double arrivalRatePerMin,
        @PositiveOrZero double averageWaitSeconds
) {}
