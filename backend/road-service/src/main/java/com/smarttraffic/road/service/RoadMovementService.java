package com.smarttraffic.roadservice.service;

import com.smarttraffic.roadservice.dto.AdvanceRoadRequest;
import com.smarttraffic.roadservice.dto.AdvanceRoadResponse;
import com.smarttraffic.roadservice.dto.RoadStateResponse;
import com.smarttraffic.roadservice.model.Direction;
import com.smarttraffic.roadservice.model.RoadQueueEntry;
import com.smarttraffic.roadservice.repository.RoadQueueRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.List;
import java.util.Objects;

// This class handles vehicle movement through the road queues.
@Service
public class RoadMovementService {

    private final RoadQueueRepository repository;
    private final RoadQueueService queueService;
    private final QueueTransaction transaction;

    public RoadMovementService(
            RoadQueueRepository repository,
            RoadQueueService queueService,
            QueueTransaction transaction) {
        this.repository = repository;
        this.queueService = queueService;
        this.transaction = transaction;
    }

    // Constructor injection to initialize required dependencies.
    public AdvanceRoadResponse advance(AdvanceRoadRequest request) {
        if (request == null || request.greenDirections() == null) {
            throw badRequest("greenDirections is required");
        }
        if (request.capacityPerDirection() == null
                || request.capacityPerDirection() <= 0) {
            throw badRequest("capacityPerDirection must be greater than zero");
        }

        EnumSet<Direction> green = validateDirections(request.greenDirections());

        return transaction.execute(() -> {
            List<Long> releasedIds = new ArrayList<>();

            // Process in enum order so the response is deterministic.
            for (Direction direction : Direction.values()) {
                if (!green.contains(direction)) {
                    continue;
                }

                List<RoadQueueEntry> queue =
                        repository.findByDirectionOrderByIdAsc(direction);

                // Emergency vehicles first; FIFO within each priority group.
                queue.sort(
                        Comparator
                                .comparingInt((RoadQueueEntry entry) ->
                                        entry.getVehicleType().isEmergency() ? 0 : 1)
                                .thenComparing(RoadQueueEntry::getId)
                );

                int releaseCount = Math.min(
                        request.capacityPerDirection(),
                        queue.size()
                );

                List<RoadQueueEntry> selected =
                        new ArrayList<>(queue.subList(0, releaseCount));

                selected.stream()
                        .map(RoadQueueEntry::getVehicleId)
                        .forEach(releasedIds::add);

                if (!selected.isEmpty()) {
                    repository.deleteAll(selected);
                }
            }

            repository.flush();

            RoadStateResponse state = queueService.snapshot();
            return new AdvanceRoadResponse(
                    List.copyOf(releasedIds),
                    state.queueLengths(),
                    state.totalWaitingVehicles()
            );
        });
    }

    // Validates the selected green traffic light directions.
    private EnumSet<Direction> validateDirections(List<Direction> directions) {
        EnumSet<Direction> unique = EnumSet.noneOf(Direction.class);

        for (Direction direction : directions) {
            if (direction == null || !unique.add(direction)) {
                throw badRequest("greenDirections contains a null or duplicate direction");
            }
        }

        boolean northSouth = unique.contains(Direction.NORTH)
                || unique.contains(Direction.SOUTH);
        boolean eastWest = unique.contains(Direction.EAST)
                || unique.contains(Direction.WEST);

        if (northSouth && eastWest) {
            throw badRequest("Conflicting green directions");
        }

        return unique;
    }

     // Creates a BAD REQUEST (400) HTTP error response.
    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}

