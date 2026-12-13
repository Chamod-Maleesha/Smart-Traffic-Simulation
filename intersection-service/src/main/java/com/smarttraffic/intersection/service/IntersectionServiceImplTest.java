package com.smarttraffic.intersection.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.smarttraffic.intersection.dto.CreateIntersectionRequest;
import com.smarttraffic.intersection.dto.IntersectionResponse;
import com.smarttraffic.intersection.dto.PhaseAllocationRequest;
import com.smarttraffic.intersection.dto.PhaseAllocationResponse;
import com.smarttraffic.intersection.exception.ResourceNotFoundException;
import com.smarttraffic.intersection.model.ControlMode;
import com.smarttraffic.intersection.model.PhaseGroup;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Transactional
class IntersectionServiceImplTest {

    @Autowired
    private IntersectionService intersectionService;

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