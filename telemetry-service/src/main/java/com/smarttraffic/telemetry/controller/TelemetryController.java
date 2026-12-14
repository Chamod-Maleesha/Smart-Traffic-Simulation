package com.smarttraffic.telemetry.controller;

import com.smarttraffic.telemetry.dto.*;
import com.smarttraffic.telemetry.service.TelemetryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/telemetry")
@Tag(name = "Telemetry")
public class TelemetryController {
    private final TelemetryService telemetryService;

    public TelemetryController(TelemetryService telemetryService) {
        this.telemetryService = telemetryService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Ingest directional traffic telemetry")
    public TelemetryResponse ingest(@Valid @RequestBody TelemetryRequest request) {
        return telemetryService.ingest(request);
    }

    @GetMapping("/{intersectionCode}")
    @Operation(summary = "Get telemetry history for an intersection")
    public List<TelemetryResponse> getByIntersection(@PathVariable String intersectionCode) {
        return telemetryService.getByIntersection(intersectionCode);
    }

    @PostMapping("/{intersectionCode}/recommend-signal")
    @Operation(summary = "Calculate demand and request green-time allocation")
    public RecommendationResponse recommendSignal(@PathVariable String intersectionCode) {
        return telemetryService.recommendSignal(intersectionCode);
    }
}
