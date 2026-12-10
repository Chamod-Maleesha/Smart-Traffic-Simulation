package com.smarttraffic.road.service;

import com.smarttraffic.road.dto.AddVehicleRequest;
import com.smarttraffic.road.dto.RoadStateResponse;

import com.smarttraffic.road.model.Direction;
import com.smarttraffic.road.model.RoadQueueEntry;

import com.smarttraffic.road.repository.RoadQueueRepository;

import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class RoadQueueService {

    private final RoadQueueRepository repository;
    private final QueueTransaction transaction;

    public RoadQueueService(
            RoadQueueRepository repository,
            QueueTransaction transaction) {

        this.repository = repository;
        this.transaction = transaction;
    }

    // Add vehicle to a road queue

    public RoadStateResponse addVehicle(
            AddVehicleRequest request) {

        return transaction.execute(() -> {

            if (repository.existsByVehicleId(
                    request.vehicleId())) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Vehicle is already in a road queue"
                );
            }

            RoadQueueEntry entry = new RoadQueueEntry(
                    request.vehicleId(),
                    request.vehicleType(),
                    request.direction()
            );

            repository.save(entry);

            return snapshot();
        });
    }

    // Get current road state

    public RoadStateResponse getState() {

        return transaction.execute(this::snapshot);
    }

    // Calculate queue lengths

    RoadStateResponse snapshot() {

        Map<Direction, Long> queueLengths =
                new LinkedHashMap<>();

        long total = 0;

        for (Direction direction : Direction.values()) {

            long count =
                    repository.countByDirection(direction);

            queueLengths.put(direction, count);

            total += count;
        }

        return new RoadStateResponse(
                queueLengths,
                total
        );
    }

    // Reset all queues

    public RoadStateResponse resetQueues() {

        return transaction.execute(() -> {

            repository.deleteAll();

            repository.flush();

            return snapshot();
        });
    }
}