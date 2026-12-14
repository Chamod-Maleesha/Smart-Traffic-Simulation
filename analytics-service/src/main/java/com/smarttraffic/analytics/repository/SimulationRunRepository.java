package com.smarttraffic.analytics.repository;

import com.smarttraffic.analytics.model.SimulationRunRecord;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface SimulationRunRepository extends JpaRepository<SimulationRunRecord, Long> {

    List<SimulationRunRecord> findByIntersectionCodeOrderByCreatedAtDesc(String intersectionCode);

    List<SimulationRunRecord> findByIntersectionCodeAndControlModeOrderByCreatedAtDesc(
            String intersectionCode, String controlMode);
}
