package com.smarttraffic.telemetry.service;

import com.smarttraffic.telemetry.dto.*;
import com.smarttraffic.telemetry.model.Direction;
import com.smarttraffic.telemetry.model.TelemetryReading;
import com.smarttraffic.telemetry.repository.TelemetryRepository;
import org.junit.jupiter.api.Test;
import org.springframework.web.client.RestTemplate;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class TelemetryServiceImplTest {
    @Test
    void ingestStoresAndReturnsTelemetry() {
        TelemetryRepository repository = mock(TelemetryRepository.class);
        RestTemplate restTemplate = mock(RestTemplate.class);
        TelemetryServiceImpl service = new TelemetryServiceImpl(repository, restTemplate);

        TelemetryRequest request = new TelemetryRequest("int-01", Direction.NORTH, true,
                7, 35.0, 40.0, 14.2);
        TelemetryReading saved = new TelemetryReading("INT-01", Direction.NORTH, true,
                7, 35.0, 40.0, 14.2);
        when(repository.save(any(TelemetryReading.class))).thenReturn(saved);

        TelemetryResponse response = service.ingest(request);

        assertEquals("INT-01", response.intersectionCode());
        assertEquals(Direction.NORTH, response.direction());
    }

    @Test
    void recommendationBalancesDirectionalDemand() {
        TelemetryRepository repository = mock(TelemetryRepository.class);
        RestTemplate restTemplate = mock(RestTemplate.class);
        TelemetryServiceImpl service = new TelemetryServiceImpl(repository, restTemplate);

        List<TelemetryReading> readings = List.of(
                new TelemetryReading("INT-01", Direction.NORTH, true, 20, 100, 50, 30),
                new TelemetryReading("INT-01", Direction.EAST, true, 5, 20, 10, 8)
        );
        when(repository.findByIntersectionCodeOrderByRecordedAtDesc("INT-01")).thenReturn(readings);
        when(restTemplate.postForObject(anyString(), any(), eq(Map.class), eq("INT-01")))
                .thenReturn(Map.of("greenSeconds", 30));

        RecommendationResponse result = service.recommendSignal("INT-01");

        assertEquals("NORTH_SOUTH", result.recommendedPhase());
        assertTrue(result.northSouthDemand() > result.eastWestDemand());
        assertTrue(result.forwardedToIntersection());
    }
}
