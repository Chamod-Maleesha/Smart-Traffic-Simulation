package com.smarttraffic.road.service;

import com.smarttraffic.road.dto.EnqueueRequest;
import com.smarttraffic.road.model.Direction;
import com.smarttraffic.road.model.QueueStatus;
import com.smarttraffic.road.model.RoadQueueEntry;
import com.smarttraffic.road.repository.RoadQueueRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

@Service
public class RoadQueueService {

    private final RoadQueueRepository repository;

    public RoadQueueService(RoadQueueRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public RoadQueueEntry enqueueVehicle(EnqueueRequest request) {
        if (repository.existsByVehicleId(request.getVehicleId())) {
            throw new IllegalArgumentException("Vehicle ID " + request.getVehicleId() + " is already registered in a road queue.");
        }

        RoadQueueEntry entry = new RoadQueueEntry(
                request.getVehicleId(),
                request.getVehicleType(),
                request.getDirection(),
                1
        );
        RoadQueueEntry saved = repository.save(entry);
        recalculateQueuePositions(request.getDirection());

        return repository.findById(saved.getId()).orElse(saved);
    }

    @Transactional(readOnly = true)
    public Map<Direction, List<RoadQueueEntry>> getAllQueues() {
        Map<Direction, List<RoadQueueEntry>> queues = new EnumMap<>(Direction.class);
        for (Direction dir : Direction.values()) {
            queues.put(dir, repository.findByDirectionAndStatusOrderByQueuePositionAsc(dir, QueueStatus.QUEUED));
        }
        return queues;
    }

    @Transactional(readOnly = true)
    public List<RoadQueueEntry> getQueueByDirection(Direction direction) {
        return repository.findByDirectionAndStatusOrderByQueuePositionAsc(direction, QueueStatus.QUEUED);
    }

    @Transactional
    public RoadQueueEntry releaseNextVehicle(Direction direction) {
        List<RoadQueueEntry> activeQueue = repository.findByDirectionAndStatusOrderByQueuePositionAsc(direction, QueueStatus.QUEUED);
        if (activeQueue.isEmpty()) {
            throw new IllegalArgumentException("No queued vehicles available in direction " + direction);
        }

        RoadQueueEntry head = activeQueue.get(0);
        head.setStatus(QueueStatus.RELEASED);
        head.setQueuePosition(1);
        repository.save(head);

        recalculateQueuePositions(direction);
        return head;
    }

    @Transactional
    public void clearAllQueues() {
        repository.deleteAll();
    }

    private void recalculateQueuePositions(Direction direction) {
        List<RoadQueueEntry> queued = repository.findByDirectionAndStatusOrderByQueuePositionAsc(direction, QueueStatus.QUEUED);
        queued.sort(Comparator
                .comparing(RoadQueueEntry::isEmergency).reversed()
                .thenComparing(RoadQueueEntry::getEnqueuedAt)
                .thenComparing(RoadQueueEntry::getId));

        for (int i = 0; i < queued.size(); i++) {
            queued.get(i).setQueuePosition(i + 1);
        }
        repository.saveAll(queued);
    }
}
