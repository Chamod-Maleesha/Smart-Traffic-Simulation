package com.smarttraffic.vehicle.repository;

import com.smarttraffic.vehicle.model.Direction;
import com.smarttraffic.vehicle.model.Vehicle;
import com.smarttraffic.vehicle.model.VehicleStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface VehicleRepository extends JpaRepository<Vehicle, Long> {
    List<Vehicle> findByDirection(Direction direction);
    List<Vehicle> findByStatus(VehicleStatus status);
    List<Vehicle> findByEmergencyTrue();
}
