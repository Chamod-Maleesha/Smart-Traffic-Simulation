package com.smarttraffic.roadservice.dto;

import com.smarttraffic.roadservice.model.Direction;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.util.List;

public record AdvanceRoadRequest(
        @NotNull List<@NotNull Direction> greenDirections,
        @NotNull @Positive Integer capacityPerDirection
) {
}
