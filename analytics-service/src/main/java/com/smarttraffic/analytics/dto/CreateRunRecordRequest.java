package com.smarttraffic.analytics.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record CreateRunRecordRequest(
        @NotBlank(message = "intersectionCode is required")
        String intersectionCode,

        @NotBlank(message = "controlMode is required")
        @Pattern(regexp = "(?i)ADAPTIVE|FIXED", message = "controlMode must be ADAPTIVE or FIXED")
        String controlMode,

        @NotBlank(message = "scenario is required")
        String scenario,

        @Min(value = 1, message = "durationSeconds must be >= 1")
        int durationSeconds,

        @Min(value = 0, message = "totalThroughput must be >= 0")
        int totalThroughput,

        @DecimalMin(value = "0.0", message = "avgWaitTimeSeconds must be >= 0")
        double avgWaitTimeSeconds,

        @DecimalMin(value = "0.0", message = "maxWaitTimeSeconds must be >= 0")
        double maxWaitTimeSeconds,

        @Min(value = 0, message = "maxQueueLength must be >= 0")
        int maxQueueLength,

        @DecimalMin(value = "0.0", message = "fairnessIndex must be >= 0")
        @DecimalMax(value = "1.0", message = "fairnessIndex must be <= 1.0")
        double fairnessIndex
) {
}
