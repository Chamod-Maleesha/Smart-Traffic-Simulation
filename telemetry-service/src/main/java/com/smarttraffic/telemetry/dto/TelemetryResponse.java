package com.smarttraffic.telemetry.dto;

import com.smarttraffic.telemetry.model.Direction;
import com.smarttraffic.telemetry.model.TelemetryReading;
import java.time.Instant;

public record TelemetryResponse(
        Long id, String intersectionCode, Direction direction, boolean sensorWorking,
        int waitingVehicles, double queueLengthMeters, double arrivalRatePerMin,
        double averageWaitSeconds, Instant recordedAt
) {
    public static TelemetryResponse from(TelemetryReading reading) {
        return new TelemetryResponse(reading.getId(), reading.getIntersectionCode(), reading.getDirection(),
                reading.isSensorWorking(), reading.getWaitingVehicles(), reading.getQueueLengthMeters(),
                reading.getArrivalRatePerMin(), reading.getAverageWaitSeconds(), reading.getRecordedAt());
    }
}
