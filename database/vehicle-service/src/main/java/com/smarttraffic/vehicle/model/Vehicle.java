package com.smarttraffic.vehicle.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;

@Entity
@Table(name = "vehicles")
public class Vehicle {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull(message = "Vehicle type is required")
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private VehicleType type;

    @NotNull(message = "Direction is required")
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Direction direction;

    @NotNull(message = "Status is required")
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 15)
    private VehicleStatus status;

    @Column(nullable = false)
    private boolean emergency;

    // 1. Empty constructor required by Spring/JPA
    public Vehicle() {
    }

    // 2. Constructor used when creating a new vehicle
    public Vehicle(VehicleType type, Direction direction) {
        this.type = type;
        this.direction = direction;
        this.status = VehicleStatus.WAITING;
        this.emergency = (type != null && type.isEmergencyType());
    }

    // Automatically runs before saving to the database
    @PrePersist
    @PreUpdate
    private void syncEmergencyFlag() {
        if (this.status == null) {
            this.status = VehicleStatus.WAITING;
        }
        this.emergency = (this.type != null && this.type.isEmergencyType());
    }

    // Getters and Setters (Encapsulation)
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public VehicleType getType() {
        return type;
    }

    public void setType(VehicleType type) {
        this.type = type;
        this.emergency = (type != null && type.isEmergencyType());
    }

    public Direction getDirection() {
        return direction;
    }

    public void setDirection(Direction direction) {
        this.direction = direction;
    }

    public VehicleStatus getStatus() {
        return status;
    }

    public void setStatus(VehicleStatus status) {
        this.status = status;
    }

    public boolean isEmergency() {
        return emergency;
    }

    public void setEmergency(boolean emergency) {
        this.emergency = emergency;
    }
}
