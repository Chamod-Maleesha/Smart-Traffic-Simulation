package com.smarttraffic.trafficlight.repository;

import com.smarttraffic.trafficlight.model.TrafficSignal;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface TrafficSignalRepository extends JpaRepository<TrafficSignal, Long> {
}
