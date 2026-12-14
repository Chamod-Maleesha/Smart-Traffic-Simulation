package com.smarttraffic.analytics.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

import com.smarttraffic.analytics.client.IntersectionMetadataClient;
import com.smarttraffic.analytics.dto.BenchmarkSummaryResponse;
import com.smarttraffic.analytics.dto.CreateRunRecordRequest;
import com.smarttraffic.analytics.dto.RunRecordResponse;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class AnalyticsServiceImplTest {

    @Autowired
    private AnalyticsService analyticsService;

    @MockitoBean
    private IntersectionMetadataClient intersectionMetadataClient;

    @Test
    void recordsRunsAndComputesBenchmarkSummary() {
        when(intersectionMetadataClient.fetchIntersectionName("INT-01"))
                .thenReturn(Optional.of("Main & 4th Ave"));

        RunRecordResponse fixed = analyticsService.recordRun(
                new CreateRunRecordRequest("INT-01", "FIXED", "uneven", 60, 48, 22.0, 45.0, 12, 0.72)
        );
        RunRecordResponse adaptive = analyticsService.recordRun(
                new CreateRunRecordRequest("INT-01", "ADAPTIVE", "uneven", 60, 64, 11.0, 24.0, 6, 0.91)
        );

        assertTrue(adaptive.efficiencyScore() > fixed.efficiencyScore());

        BenchmarkSummaryResponse summary = analyticsService.getBenchmarkSummary("INT-01");
        assertEquals("Main & 4th Ave", summary.intersectionName());
        assertEquals(1, summary.fixedRunCount());
        assertEquals(1, summary.adaptiveRunCount());
        assertEquals(50.0, summary.waitReductionPercent());

        String csv = analyticsService.exportRunsAsCsv("INT-01");
        assertTrue(csv.contains("INT-01,ADAPTIVE,uneven"));
    }
}
