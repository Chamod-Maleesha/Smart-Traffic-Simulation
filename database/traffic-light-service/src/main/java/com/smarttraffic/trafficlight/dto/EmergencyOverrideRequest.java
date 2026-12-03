package com.smarttraffic.trafficlight.dto;

import com.smarttraffic.trafficlight.model.Direction;
import com.smarttraffic.trafficlight.model.EmergencyVehicleType;
import jakarta.validation.constraints.NotNull;

public class EmergencyOverrideRequest {

    @NotNull(message = "Emergency direction is required (NORTH, SOUTH, EAST, WEST)")
    private Direction direction;

    @NotNull(message = "Emergency vehicle type is required (AMBULANCE, FIRE_TRUCK)")
    private EmergencyVehicleType vehicleType;

    public Direction getDirection() {
        return direction;
    }

    public void setDirection(Direction direction) {
        this.direction = direction;
    }

    public EmergencyVehicleType getVehicleType() {
        return vehicleType;
    }

    public void setVehicleType(EmergencyVehicleType vehicleType) {
        this.vehicleType = vehicleType;
    }
}
