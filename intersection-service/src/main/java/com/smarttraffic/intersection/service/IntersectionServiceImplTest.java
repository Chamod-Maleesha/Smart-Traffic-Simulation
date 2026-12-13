// Defines the package for intersection service test classes.
package com.smarttraffic.intersection.service;

// Imports JUnit assertion methods used to verify test results.
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

// Imports DTO classes used to create intersections and calculate phase allocations.
import com.smarttraffic.intersection.dto.CreateIntersectionRequest;
import com.smarttraffic.intersection.dto.IntersectionResponse;
import com.smarttraffic.intersection.dto.PhaseAllocationRequest;
import com.smarttraffic.intersection.dto.PhaseAllocationResponse;

// Imports the exception thrown when an intersection cannot be found.
import com.smarttraffic.intersection.exception.ResourceNotFoundException;

// Imports intersection control mode and traffic signal phase models.
import com.smarttraffic.intersection.model.ControlMode;
import com.smarttraffic.intersection.model.PhaseGroup;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

// Loads the complete Spring Boot application context for integration testing.
@SpringBootTest
// Rolls back database changes after each test method.
@Transactional
class IntersectionServiceImplTest {

    // Injects the intersection service to test its business logic.
    @Autowired
    private IntersectionService intersectionService;

    // Tests intersection creation and adaptive green time allocation.
    @Test
    void createsIntersectionAndComputesAdaptiveGreenAllocation() {
        IntersectionResponse created = intersectionService.createIntersection(
                new CreateIntersectionRequest("INT-01", "Main & 4th Ave", ControlMode.ADAPTIVE, 8, 45)
        );

        assertEquals("INT-01", created.code());
        assertEquals(PhaseGroup.NORTH_SOUTH, created.activePhase());

        PhaseAllocationResponse allocation = intersectionService.calculateGreenAllocation(
                "INT-01",
                new PhaseAllocationRequest(75.0, 25.0)
        );

        assertEquals(ControlMode.ADAPTIVE, allocation.controlMode());
        assertTrue(allocation.allocatedGreenSeconds() > 25);
    }

    // Tests fixed signal timing strategy and traffic signal phase switching.
    @Test
    void switchesToFixedStrategyAndTogglesPhase() {
        intersectionService.createIntersection(
                new CreateIntersectionRequest("INT-02", "Oak & Pine", ControlMode.FIXED, 8, 45)
        );

        PhaseAllocationResponse allocation = intersectionService.calculateGreenAllocation(
                "INT-02",
                new PhaseAllocationRequest(100.0, 0.0)
        );
        assertEquals(25, allocation.allocatedGreenSeconds());

        IntersectionResponse toggled = intersectionService.togglePhase("INT-02");
        assertEquals(PhaseGroup.EAST_WEST, toggled.activePhase());
    }

    // Tests whether the service throws an exception for a missing intersection.
    @Test
    void throwsNotFoundForMissingIntersection() {
        assertThrows(ResourceNotFoundException.class, () -> intersectionService.getByCode("UNKNOWN"));
    }
}