package com.smarttraffic.road.repository;

import com.smarttraffic.road.model.Direction;
import com.smarttraffic.road.model.RoadQueueEntry;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RoadQueueRepository
        extends JpaRepository<RoadQueueEntry, Long> {

    boolean existsByVehicleId(Long vehicleId);

    long countByDirection(Direction direction);

    List<RoadQueueEntry>
    findByDirectionOrderByIdAsc(Direction direction);
}