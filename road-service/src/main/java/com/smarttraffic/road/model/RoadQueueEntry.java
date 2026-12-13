package com.smarttraffic.road.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "road_queue_entries",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_road_queue_vehicle_id", columnNames = "vehicle_id")
        },
        indexes = {
                @Index(name = "idx_direction_status_pos", columnList = "direction, status, queue_position")
        }
)
public class RoadQueueEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull(message = "Vehicle ID is required")
    @Column(name = "vehicle_id", nullable = false, unique = true)
    private Long vehicleId;

    @NotNull(message = "Vehicle type is required")
    @Enumerated(EnumType.STRING)
    @Column(name = "vehicle_type", nullable = false, length = 20)
    private VehicleType vehicleType;

    @NotNull(message = "Direction is required")
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Direction direction;

    @Min(value = 1, message = "Queue position must be at least 1")
    @Column(name = "queue_position", nullable = false)
    private int queuePosition;

    @NotNull(message = "Queue status is required")
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 15)
    private QueueStatus status;

    @Column(nullable = false)
    private boolean emergency;

    @Column(name = "enqueued_at", nullable = false)
    private LocalDateTime enqueuedAt;

    public RoadQueueEntry() {
    }

    public RoadQueueEntry(Long vehicleId, VehicleType vehicleType, Direction direction, int queuePosition) {
        this.vehicleId = vehicleId;
        this.vehicleType = vehicleType;
        this.direction = direction;
        this.queuePosition = queuePosition;
        this.status = QueueStatus.QUEUED;
        this.emergency = (vehicleType != null && vehicleType.isEmergencyType());
        this.enqueuedAt = LocalDateTime.now();
    }

    @PrePersist
    @PreUpdate
    private void syncDefaults() {
        if (this.status == null) {
            this.status = QueueStatus.QUEUED;
        }
        if (this.enqueuedAt == null) {
            this.enqueuedAt = LocalDateTime.now();
        }
        this.emergency = (this.vehicleType != null && this.vehicleType.isEmergencyType());
    }

    // Getters and Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getVehicleId() {
        return vehicleId;
    }

    public void setVehicleId(Long vehicleId) {
        this.vehicleId = vehicleId;
    }

    public VehicleType getVehicleType() {
        return vehicleType;
    }

    public void setVehicleType(VehicleType vehicleType) {
        this.vehicleType = vehicleType;
        this.emergency = (vehicleType != null && vehicleType.isEmergencyType());
    }

    public Direction getDirection() {
        return direction;
    }

    public void setDirection(Direction direction) {
        this.direction = direction;
    }

    public int getQueuePosition() {
        return queuePosition;
    }

    public void setQueuePosition(int queuePosition) {
        this.queuePosition = queuePosition;
    }

    public QueueStatus getStatus() {
        return status;
    }

    public void setStatus(QueueStatus status) {
        this.status = status;
    }

    public boolean isEmergency() {
        return emergency;
    }

    public void setEmergency(boolean emergency) {
        this.emergency = emergency;
    }

    public LocalDateTime getEnqueuedAt() {
        return enqueuedAt;
    }

    public void setEnqueuedAt(LocalDateTime enqueuedAt) {
        this.enqueuedAt = enqueuedAt;
    }
}
