package com.smarttraffic.road;

import com.smarttraffic.road.dto.AddVehicleRequest;
import com.smarttraffic.road.model.Direction;
import com.smarttraffic.road.model.VehicleType;
import com.smarttraffic.road.service.RoadQueueService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:queue-test",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.sql.init.mode=never",
        "spring.flyway.enabled=false",
        "spring.liquibase.enabled=false"
})
class RoadQueueServiceTest {

    @Autowired
    private RoadQueueService service;

    @BeforeEach
    void setup() {

        service.resetQueues();
    }

    @Test
    void testAddVehicle() {

        var request = new AddVehicleRequest(
                1L,
                VehicleType.CAR,
                Direction.NORTH
        );

        var result = service.addVehicle(request);

        assertEquals(
                1L,
                result.totalWaitingVehicles()
        );

        assertEquals(
                1L,
                result.queueLengths()
                        .get(Direction.NORTH)
                        .longValue()
        );
    }

    @Test
    void testAllFourDirections() {

        long id = 1;

        for (Direction direction : Direction.values()) {

            service.addVehicle(
                    new AddVehicleRequest(
                            id++,
                            VehicleType.CAR,
                            direction
                    )
            );
        }

        var result = service.getState();

        assertEquals(
                4L,
                result.totalWaitingVehicles()
        );

        for (Direction direction : Direction.values()) {

            assertEquals(
                    1L,
                    result.queueLengths()
                            .get(direction)
                            .longValue()
            );
        }
    }

    @Test
    void testDuplicateVehicle() {

        var request = new AddVehicleRequest(
                1L,
                VehicleType.CAR,
                Direction.NORTH
        );

        service.addVehicle(request);

        var error = assertThrows(
                ResponseStatusException.class,
                () -> service.addVehicle(request)
        );

        assertEquals(
                409,
                error.getStatusCode().value()
        );
    }

    @Test
    void testEmergencyVehicles() {

        service.addVehicle(
                new AddVehicleRequest(
                        1L,
                        VehicleType.AMBULANCE,
                        Direction.NORTH
                )
        );

        service.addVehicle(
                new AddVehicleRequest(
                        2L,
                        VehicleType.FIRE_TRUCK,
                        Direction.SOUTH
                )
        );

        assertEquals(
                2L,
                service.getState()
                        .totalWaitingVehicles()
        );
    }

    @Test
    void testResetQueues() {

        service.addVehicle(
                new AddVehicleRequest(
                        1L,
                        VehicleType.CAR,
                        Direction.NORTH
                )
        );

        service.resetQueues();

        assertEquals(
                0L,
                service.getState()
                        .totalWaitingVehicles()
        );

        for (Direction direction : Direction.values()) {

            assertEquals(
                    0L,
                    service.getState()
                            .queueLengths()
                            .get(direction)
                            .longValue()
            );
        }
    }
}