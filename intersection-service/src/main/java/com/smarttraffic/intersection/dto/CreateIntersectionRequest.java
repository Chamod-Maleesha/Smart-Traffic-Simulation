package com.smarttraffic.intersection.dto;

import com.smarttraffic.intersection.model.ControlMode;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateIntersectionRequest(
        @NotBlank(message = "Intersection code is required")
        @Size(max = 64, message = "Code must be at most 64 characters")
        String code,

        @NotBlank(message = "Intersection name is required")
        @Size(max = 120, message = "Name must be at most 120 characters")
        String name,

        @NotNull(message = "Control mode is required")
        ControlMode controlMode,

        @Min(value = 5, message = "minGreenSeconds must be at least 5")
        @Max(value = 30, message = "minGreenSeconds must be at most 30")
        Integer minGreenSeconds,

        @Min(value = 20, message = "maxGreenSeconds must be at least 20")
        @Max(value = 90, message = "maxGreenSeconds must be at most 90")
        Integer maxGreenSeconds
) {
}
