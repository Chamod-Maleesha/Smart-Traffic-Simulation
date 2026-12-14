package com.smarttraffic.analytics.controller;

import com.smarttraffic.analytics.dto.BenchmarkSummaryResponse;
import com.smarttraffic.analytics.dto.CreateRunRecordRequest;
import com.smarttraffic.analytics.dto.RunRecordResponse;
import com.smarttraffic.analytics.service.AnalyticsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/analytics")
@CrossOrigin(origins = "*")
@Tag(name = "Analytics", description = "Simulation Run History & Fixed vs. Adaptive Benchmark API")
public class AnalyticsController {

    private final AnalyticsService service;

    public AnalyticsController(AnalyticsService service) {
        this.service = service;
    }

    @PostMapping("/runs")
    @Operation(summary = "Archive a completed simulation run")
    public ResponseEntity<RunRecordResponse> recordRun(@Valid @RequestBody CreateRunRecordRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.recordRun(request));
    }

    @GetMapping("/runs/{intersectionCode}")
    @Operation(summary = "List archived simulation runs for an intersection (with optional mode/scenario filters)")
    public ResponseEntity<List<RunRecordResponse>> getRuns(
            @PathVariable String intersectionCode,
            @RequestParam(required = false) String controlMode,
            @RequestParam(required = false) String scenario) {
        return ResponseEntity.ok(service.getRunsByIntersection(intersectionCode, controlMode, scenario));
    }

    @GetMapping("/benchmark/{intersectionCode}")
    @Operation(summary = "Compare Fixed-Time vs Adaptive performance for an intersection")
    public ResponseEntity<BenchmarkSummaryResponse> getBenchmark(@PathVariable String intersectionCode) {
        return ResponseEntity.ok(service.getBenchmarkSummary(intersectionCode));
    }

    @GetMapping(value = "/runs/{intersectionCode}/export", produces = "text/csv")
    @Operation(summary = "Export archived simulation runs as CSV")
    public ResponseEntity<String> exportCsv(@PathVariable String intersectionCode) {
        String csv = service.exportRunsAsCsv(intersectionCode);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"runs-" + intersectionCode + ".csv\"")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(csv);
    }

    @DeleteMapping("/runs/{id}")
    @Operation(summary = "Delete an archived simulation run by ID")
    public ResponseEntity<Void> deleteRun(@PathVariable Long id) {
        service.deleteRun(id);
        return ResponseEntity.noContent().build();
    }
}
