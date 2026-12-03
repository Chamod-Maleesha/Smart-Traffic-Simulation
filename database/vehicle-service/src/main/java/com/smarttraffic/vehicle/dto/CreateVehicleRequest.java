package com.smarttraffic.vehicle.dto;

import com.smarttraffic.vehicle.model.Direction;
import com.smarttraffic.vehicle.model.VehicleType;
import jakarta.validation.constraints.NotNull;

public class CreateVehicleRequest {

    @NotNull(message = "Vehicle type is required")
    private VehicleType type;

    @NotNull(message = "Direction is required")
    private Direction direction;

    public VehicleType getType() {
        return type;
    }

    public void setType(VehicleType type) {
        this.type = type;
    }

    public Direction getDirection() {
        return direction;
    }

    public void setDirection(Direction direction) {
        this.direction = direction;
    }
}
