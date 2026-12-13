package com.smarttraffic.road.repository;

import com.smarttraffic.road.model.Direction;
import com.smarttraffic.road.model.QueueStatus;
import com.smarttraffic.road.model.RoadQueueEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RoadQueueRepository extends JpaRepository<RoadQueueEntry, Long> {
    List<RoadQueueEntry> findByDirectionAndStatusOrderByQueuePositionAsc(Direction direction, QueueStatus status);
    List<RoadQueueEntry> findByStatusOrderByDirectionAscQueuePositionAsc(QueueStatus status);
    Optional<RoadQueueEntry> findByVehicleId(Long vehicleId);
    boolean existsByVehicleId(Long vehicleId);
}
