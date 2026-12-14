package com.smarttraffic.telemetry.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "telemetry_readings", indexes = @Index(name = "idx_telemetry_intersection", columnList = "intersection_code, recorded_at"))
public class TelemetryReading {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "intersection_code", nullable = false, length = 32)
    private String intersectionCode;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Direction direction;

    @Column(nullable = false)
    private boolean sensorWorking;

    @Column(nullable = false)
    private int waitingVehicles;

    @Column(nullable = false)
    private double queueLengthMeters;

    @Column(nullable = false)
    private double arrivalRatePerMin;

    @Column(nullable = false)
    private double averageWaitSeconds;

    @Column(name = "recorded_at", nullable = false)
    private Instant recordedAt;

    protected TelemetryReading() {}

    public TelemetryReading(String intersectionCode, Direction direction, boolean sensorWorking,
                            int waitingVehicles, double queueLengthMeters, double arrivalRatePerMin,
                            double averageWaitSeconds) {
        this.intersectionCode = intersectionCode;
        this.direction = direction;
        this.sensorWorking = sensorWorking;
        this.waitingVehicles = waitingVehicles;
        this.queueLengthMeters = queueLengthMeters;
        this.arrivalRatePerMin = arrivalRatePerMin;
        this.averageWaitSeconds = averageWaitSeconds;
        this.recordedAt = Instant.now();
    }

    @PrePersist
    void assignRecordedAt() {
        if (recordedAt == null) recordedAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getIntersectionCode() { return intersectionCode; }
    public Direction getDirection() { return direction; }
    public boolean isSensorWorking() { return sensorWorking; }
    public int getWaitingVehicles() { return waitingVehicles; }
    public double getQueueLengthMeters() { return queueLengthMeters; }
    public double getArrivalRatePerMin() { return arrivalRatePerMin; }
    public double getAverageWaitSeconds() { return averageWaitSeconds; }
    public Instant getRecordedAt() { return recordedAt; }
}
