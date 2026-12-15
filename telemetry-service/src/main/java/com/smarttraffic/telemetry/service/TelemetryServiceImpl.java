package com.smarttraffic.telemetry.service;

import com.smarttraffic.telemetry.dto.*;
import com.smarttraffic.telemetry.exception.ResourceNotFoundException;
import com.smarttraffic.telemetry.model.Direction;
import com.smarttraffic.telemetry.model.TelemetryReading;
import com.smarttraffic.telemetry.repository.TelemetryRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;

import java.util.*;

@Service
public class TelemetryServiceImpl implements TelemetryService {
    private static final Logger log = LoggerFactory.getLogger(TelemetryServiceImpl.class);
    private final TelemetryRepository repository;
    private final RestTemplate restTemplate;

    public TelemetryServiceImpl(TelemetryRepository repository, RestTemplate restTemplate) {
        this.repository = repository;
        this.restTemplate = restTemplate;
    }

    @Override
    @Transactional
    public TelemetryResponse ingest(TelemetryRequest request) {
        TelemetryReading reading = new TelemetryReading(request.intersectionCode().trim().toUpperCase(),
                request.direction(), request.sensorWorking(), request.waitingVehicles(),
                request.queueLengthMeters(), request.arrivalRatePerMin(), request.averageWaitSeconds());
        return TelemetryResponse.from(repository.save(reading));
    }

    @Override
    @Transactional(readOnly = true)
    public List<TelemetryResponse> getByIntersection(String intersectionCode) {
        String code = intersectionCode.trim().toUpperCase();
        List<TelemetryReading> readings = repository.findByIntersectionCodeOrderByRecordedAtDesc(code);
        if (readings.isEmpty()) throw new ResourceNotFoundException("No telemetry found for intersection: " + code);
        return readings.stream().map(TelemetryResponse::from).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public RecommendationResponse recommendSignal(String intersectionCode) {
        String code = intersectionCode.trim().toUpperCase();
        List<TelemetryReading> readings = repository.findByIntersectionCodeOrderByRecordedAtDesc(code);
        if (readings.isEmpty()) throw new ResourceNotFoundException("No telemetry found for intersection: " + code);

        EnumMap<Direction, TelemetryReading> latest = new EnumMap<>(Direction.class);
        for (TelemetryReading reading : readings) {
            latest.putIfAbsent(reading.getDirection(), reading);
        }

        double northSouth = directionalDemand(latest, Direction.NORTH, Direction.SOUTH);
        double eastWest = directionalDemand(latest, Direction.EAST, Direction.WEST);

        double sum = northSouth + eastWest;
        double nsDemand = sum == 0 ? 50.0 : round(northSouth * 100.0 / sum);
        double ewDemand = round(100.0 - nsDemand);

        String recommendedPhase;
        double difference = Math.abs(nsDemand - ewDemand);
        if (difference < 5.0) recommendedPhase = "BALANCED";
        else recommendedPhase = nsDemand > ewDemand ? "NORTH_SOUTH" : "EAST_WEST";

        PhaseAllocationRequest allocation = new PhaseAllocationRequest(nsDemand, ewDemand);
        Map<String, Object> intersectionAllocation = null;
        boolean forwarded = false;
        try {
            intersectionAllocation = restTemplate.postForObject(
                    "http://intersection-service/api/v1/intersections/{code}/allocate-green",
                    allocation, Map.class, code);
            forwarded = intersectionAllocation != null;
        } catch (HttpClientErrorException ex) {
            log.warn("Intersection service rejected allocation for {} with {}: {}",
                    code, ex.getStatusCode(), ex.getResponseBodyAsString());
            intersectionAllocation = Map.of(
                    "status", "CLIENT_ERROR",
                    "httpStatus", ex.getStatusCode().value(),
                    "message", "Intersection service rejected request: " + ex.getStatusCode()
            );
        } catch (RuntimeException ex) {
            log.error("Intersection service unavailable while allocating phase for {}: {}", code, ex.getMessage(), ex);
            intersectionAllocation = Map.of("status", "LOCAL_FALLBACK", "message", "Intersection service unavailable");
        }

        return new RecommendationResponse(code, nsDemand, ewDemand, recommendedPhase,
                intersectionAllocation, forwarded);
    }

    private double directionalDemand(EnumMap<Direction, TelemetryReading> latest, Direction... directions) {
        double total = 0;
        for (Direction direction : directions) {
            TelemetryReading r = latest.get(direction);
            if (r == null || !r.isSensorWorking()) continue;
            total += r.getWaitingVehicles() * 2.0
                    + r.getQueueLengthMeters() * 0.5
                    + r.getArrivalRatePerMin() * 0.4
                    + r.getAverageWaitSeconds() * 0.3;
        }
        return total;
    }

    private double round(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
