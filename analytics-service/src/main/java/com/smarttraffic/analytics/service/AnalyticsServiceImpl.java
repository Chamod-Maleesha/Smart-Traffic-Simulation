package com.smarttraffic.analytics.service;

import com.smarttraffic.analytics.client.IntersectionMetadataClient;
import com.smarttraffic.analytics.dto.BenchmarkSummaryResponse;
import com.smarttraffic.analytics.dto.CreateRunRecordRequest;
import com.smarttraffic.analytics.dto.RunRecordResponse;
import com.smarttraffic.analytics.exception.ResourceNotFoundException;
import com.smarttraffic.analytics.model.SimulationRunRecord;
import com.smarttraffic.analytics.repository.SimulationRunRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class AnalyticsServiceImpl implements AnalyticsService {

    private final SimulationRunRepository repository;
    private final IntersectionMetadataClient intersectionMetadataClient;

    public AnalyticsServiceImpl(
            SimulationRunRepository repository,
            IntersectionMetadataClient intersectionMetadataClient) {
        this.repository = repository;
        this.intersectionMetadataClient = intersectionMetadataClient;
    }

    @Override
    public RunRecordResponse recordRun(CreateRunRecordRequest request) {
        SimulationRunRecord entity = new SimulationRunRecord();
        entity.setIntersectionCode(normalizeCode(request.intersectionCode()));
        entity.setControlMode(request.controlMode().toUpperCase());
        entity.setScenario(request.scenario());
        entity.setDurationSeconds(request.durationSeconds());
        entity.setTotalThroughput(request.totalThroughput());
        entity.setAvgWaitTimeSeconds(request.avgWaitTimeSeconds());
        entity.setMaxWaitTimeSeconds(request.maxWaitTimeSeconds());
        entity.setMaxQueueLength(request.maxQueueLength());
        entity.setFairnessIndex(request.fairnessIndex());
        return RunRecordResponse.from(repository.save(entity));
    }

    @Override
    @Transactional(readOnly = true)
    public List<RunRecordResponse> getRunsByIntersection(
            String intersectionCode, String controlMode, String scenario) {
        String code = normalizeCode(intersectionCode);
        return repository.findByIntersectionCodeOrderByCreatedAtDesc(code)
                .stream()
                .filter(r -> controlMode == null || controlMode.isBlank()
                        || r.getControlMode().equalsIgnoreCase(controlMode))
                .filter(r -> scenario == null || scenario.isBlank()
                        || r.getScenario().equalsIgnoreCase(scenario))
                .map(RunRecordResponse::from)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public BenchmarkSummaryResponse getBenchmarkSummary(String intersectionCode) {
        String code = normalizeCode(intersectionCode);
        List<SimulationRunRecord> fixedRuns =
                repository.findByIntersectionCodeAndControlModeOrderByCreatedAtDesc(code, "FIXED");
        List<SimulationRunRecord> adaptiveRuns =
                repository.findByIntersectionCodeAndControlModeOrderByCreatedAtDesc(code, "ADAPTIVE");

        double fixedAvgWait = fixedRuns.stream()
                .mapToDouble(SimulationRunRecord::getAvgWaitTimeSeconds)
                .average()
                .orElse(0.0);
        double adaptiveAvgWait = adaptiveRuns.stream()
                .mapToDouble(SimulationRunRecord::getAvgWaitTimeSeconds)
                .average()
                .orElse(0.0);

        double reduction = fixedAvgWait > 0.0
                ? ((fixedAvgWait - adaptiveAvgWait) / fixedAvgWait) * 100.0
                : 0.0;

        String intersectionName = intersectionMetadataClient
                .fetchIntersectionName(code)
                .orElse(code);

        return new BenchmarkSummaryResponse(
                code,
                intersectionName,
                fixedRuns.size(),
                adaptiveRuns.size(),
                Math.round(fixedAvgWait * 10.0) / 10.0,
                Math.round(adaptiveAvgWait * 10.0) / 10.0,
                Math.round(reduction * 10.0) / 10.0
        );
    }

    @Override
    @Transactional(readOnly = true)
    public String exportRunsAsCsv(String intersectionCode) {
        String code = normalizeCode(intersectionCode);
        List<SimulationRunRecord> runs = repository.findByIntersectionCodeOrderByCreatedAtDesc(code);
        StringBuilder sb = new StringBuilder();
        sb.append("id,intersectionCode,controlMode,scenario,durationSeconds,totalThroughput,avgWaitTimeSeconds,maxWaitTimeSeconds,maxQueueLength,fairnessIndex,efficiencyScore,createdAt\n");
        for (SimulationRunRecord r : runs) {
            sb.append(r.getId()).append(',')
              .append(escapeCsv(r.getIntersectionCode())).append(',')
              .append(r.getControlMode()).append(',')
              .append(escapeCsv(r.getScenario())).append(',')
              .append(r.getDurationSeconds()).append(',')
              .append(r.getTotalThroughput()).append(',')
              .append(r.getAvgWaitTimeSeconds()).append(',')
              .append(r.getMaxWaitTimeSeconds()).append(',')
              .append(r.getMaxQueueLength()).append(',')
              .append(r.getFairnessIndex()).append(',')
              .append(r.computeEfficiencyScore()).append(',')
              .append(r.getCreatedAt()).append('\n');
        }
        return sb.toString();
    }

    @Override
    public void deleteRun(Long id) {
        if (!repository.existsById(id)) {
            throw new ResourceNotFoundException("Simulation run not found: " + id);
        }
        repository.deleteById(id);
    }

    private String normalizeCode(String code) {
        return code.trim().toUpperCase();
    }

    private String escapeCsv(String value) {
        if (value == null) return "\"\"";
        return "\"" + value.replace("\"", "\"\"") + "\"";
    }
}
