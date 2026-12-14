package com.smarttraffic.analytics.service;

import com.smarttraffic.analytics.dto.BenchmarkSummaryResponse;
import com.smarttraffic.analytics.dto.CreateRunRecordRequest;
import com.smarttraffic.analytics.dto.RunRecordResponse;

import java.util.List;

public interface AnalyticsService {

    RunRecordResponse recordRun(CreateRunRecordRequest request);

    List<RunRecordResponse> getRunsByIntersection(String intersectionCode, String controlMode, String scenario);

    BenchmarkSummaryResponse getBenchmarkSummary(String intersectionCode);

    String exportRunsAsCsv(String intersectionCode);

    void deleteRun(Long id);
}
