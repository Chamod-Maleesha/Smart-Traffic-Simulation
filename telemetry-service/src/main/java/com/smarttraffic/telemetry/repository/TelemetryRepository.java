package com.smarttraffic.telemetry.repository;

import com.smarttraffic.telemetry.model.TelemetryReading;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TelemetryRepository extends JpaRepository<TelemetryReading, Long> {
    List<TelemetryReading> findByIntersectionCodeOrderByRecordedAtDesc(String intersectionCode);
}
