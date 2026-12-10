package com.smarttraffic.road.dto;

import com.smarttraffic.road.model.Direction;
import com.smarttraffic.road.model.VehicleType;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record AddVehicleRequest(

        @NotNull
        @Positive
        Long vehicleId,

        @NotNull
        VehicleType vehicleType,

        @NotNull
        Direction direction

) {
}