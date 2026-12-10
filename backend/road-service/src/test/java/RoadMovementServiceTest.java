package com.smarttraffic.roadservice;

import com.smarttraffic.roadservice.dto.AddVehicleRequest;
import com.smarttraffic.roadservice.dto.AdvanceRoadRequest;
import com.smarttraffic.roadservice.model.Direction;
import com.smarttraffic.roadservice.model.VehicleType;
import com.smarttraffic.roadservice.service.RoadMovementService;
import com.smarttraffic.roadservice.service.RoadQueueService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;


// Starts the Spring Boot application for integration testing.
// Uses an in-memory H2 database for testing.
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:road-movement-test;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.sql.init.mode=never",
        "spring.flyway.enabled=false",
        "spring.liquibase.enabled=false"
})
class RoadMovementTest {

    @Autowired
    private RoadQueueService queueService;

    @Autowired
    private RoadMovementService movementService;

    @BeforeEach
    void clearQueues() {
        queueService.resetQueues();
    }

         // Helper method to add a vehicle to a specific road queue.
    private void add(long vehicleId, VehicleType type, Direction direction) {
        queueService.addVehicle(new AddVehicleRequest(vehicleId, type, direction));
    }

// Tests whether only vehicles in green directions are released
// and the maximum release capacity is respected.
    @Test
    void releasesOnlyGreenDirectionAndRespectsCapacity() {
        add(101, VehicleType.CAR, Direction.NORTH);
        add(102, VehicleType.CAR, Direction.NORTH);
        add(201, VehicleType.CAR, Direction.EAST);

        var result = movementService.advance(
                new AdvanceRoadRequest(List.of(Direction.NORTH), 1));

        assertEquals(List.of(101L), result.releasedVehicleIds());
        assertEquals(2L, result.totalWaitingVehicles());
    }

// Tests whether emergency vehicles get priority over normal vehicles.   
    @Test
    void emergencyVehiclesAreReleasedBeforeNormalVehicles() {
        add(1, VehicleType.CAR, Direction.NORTH);
        add(2, VehicleType.AMBULANCE, Direction.NORTH);
        add(3, VehicleType.FIRE_TRUCK, Direction.NORTH);

        var result = movementService.advance(
                new AdvanceRoadRequest(List.of(Direction.NORTH), 2));

        assertEquals(List.of(2L, 3L), result.releasedVehicleIds());
    }

 // Tests whether FIFO (First In, First Out) is maintained
// for vehicles with the same priority.
    @Test
    void fifoIsMaintainedWithinSamePriority() {
        add(10, VehicleType.CAR, Direction.SOUTH);
        add(11, VehicleType.BUS, Direction.SOUTH);

        var result = movementService.advance(
                new AdvanceRoadRequest(List.of(Direction.SOUTH), 1));

        assertEquals(List.of(10L), result.releasedVehicleIds());
    }
// Tests whether no vehicles are released when all traffic lights are red.
    @Test
    void allRedReleasesNoVehicles() {
        add(1, VehicleType.AMBULANCE, Direction.NORTH);

        var result = movementService.advance(
                new AdvanceRoadRequest(List.of(), 2));

        assertTrue(result.releasedVehicleIds().isEmpty());
        assertEquals(1L, result.totalWaitingVehicles());
    }

// Tests whether conflicting green directions are rejected.
    @Test
    void conflictingGreenDirectionsAreRejected() {
        var request = new AdvanceRoadRequest(
                List.of(Direction.NORTH, Direction.EAST), 1);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> movementService.advance(request));

        assertEquals(400, exception.getStatusCode().value());
    }

 // Tests whether a zero vehicle release capacity is rejected.
    @Test
    void zeroCapacityIsRejected() {
        var request = new AdvanceRoadRequest(
                List.of(Direction.NORTH), 0);

        assertThrows(
                ResponseStatusException.class,
                () -> movementService.advance(request));
    }

// Tests whether duplicate green directions are rejected.
    @Test
    void duplicateGreenDirectionIsRejected() {
        var request = new AdvanceRoadRequest(
                List.of(Direction.NORTH, Direction.NORTH), 1);

        assertThrows(
                ResponseStatusException.class,
                () -> movementService.advance(request));
    }
}

