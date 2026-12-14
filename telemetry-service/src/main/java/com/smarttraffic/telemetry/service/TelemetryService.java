package com.smarttraffic.telemetry.service;

import com.smarttraffic.telemetry.dto.*;
import com.smarttraffic.telemetry.model.Direction;
import com.smarttraffic.telemetry.model.TelemetryReading;

import java.util.List;

public interface TelemetryService {
    TelemetryResponse ingest(TelemetryRequest request);
    List<TelemetryResponse> getByIntersection(String intersectionCode);
    RecommendationResponse recommendSignal(String intersectionCode);
}
