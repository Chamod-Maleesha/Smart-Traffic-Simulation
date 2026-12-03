package com.smarttraffic.trafficlight.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

@Entity
@Table(name = "traffic_signals")
public class TrafficSignal {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull(message = "Current signal phase is required")
    @Enumerated(EnumType.STRING)
    @Column(name = "current_phase", nullable = false, length = 30)
    private SignalPhase currentPhase;

    @Column(name = "green_directions", nullable = false, length = 30)
    private String greenDirections;

    @Column(name = "yellow_directions", nullable = false, length = 30)
    private String yellowDirections;

    @Min(value = 0, message = "Remaining time cannot be negative")
    @Column(name = "remaining_time", nullable = false)
    private int remainingTime;

    @Column(name = "emergency_active", nullable = false)
    private boolean emergencyActive;

    @Enumerated(EnumType.STRING)
    @Column(name = "priority_direction", length = 10)
    private Direction priorityDirection;

    @Enumerated(EnumType.STRING)
    @Column(name = "priority_vehicle_type", length = 20)
    private EmergencyVehicleType priorityVehicleType;

    // Default constructor required by JPA
    public TrafficSignal() {
    }

    // Parameterized constructor initializing safe North-South Green state
    public TrafficSignal(SignalPhase currentPhase, String greenDirections, String yellowDirections, int remainingTime) {
        this.currentPhase = currentPhase;
        this.greenDirections = greenDirections;
        this.yellowDirections = yellowDirections;
        this.remainingTime = remainingTime;
        this.emergencyActive = false;
    }

    // Getters and Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public SignalPhase getCurrentPhase() {
        return currentPhase;
    }

    public void setCurrentPhase(SignalPhase currentPhase) {
        this.currentPhase = currentPhase;
    }

    public String getGreenDirections() {
        return greenDirections;
    }

    public void setGreenDirections(String greenDirections) {
        this.greenDirections = greenDirections;
    }

    public String getYellowDirections() {
        return yellowDirections;
    }

    public void setYellowDirections(String yellowDirections) {
        this.yellowDirections = yellowDirections;
    }

    public int getRemainingTime() {
        return remainingTime;
    }

    public void setRemainingTime(int remainingTime) {
        this.remainingTime = remainingTime;
    }

    public boolean isEmergencyActive() {
        return emergencyActive;
    }

    public void setEmergencyActive(boolean emergencyActive) {
        this.emergencyActive = emergencyActive;
    }

    public Direction getPriorityDirection() {
        return priorityDirection;
    }

    public void setPriorityDirection(Direction priorityDirection) {
        this.priorityDirection = priorityDirection;
    }

    public EmergencyVehicleType getPriorityVehicleType() {
        return priorityVehicleType;
    }

    public void setPriorityVehicleType(EmergencyVehicleType priorityVehicleType) {
        this.priorityVehicleType = priorityVehicleType;
    }
}
