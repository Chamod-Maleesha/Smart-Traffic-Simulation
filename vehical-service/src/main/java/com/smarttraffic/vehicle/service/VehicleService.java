package com.smarttraffic.vehicle.service;

import com.smarttraffic.vehicle.dto.CreateVehicleRequest;
import com.smarttraffic.vehicle.exception.VehicleNotFoundException;
import com.smarttraffic.vehicle.model.Vehicle;
import com.smarttraffic.vehicle.model.VehicleStatus;
import com.smarttraffic.vehicle.repository.VehicleRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class VehicleService {

    private final VehicleRepository vehicleRepository;

    public VehicleService(VehicleRepository vehicleRepository) {
        this.vehicleRepository = vehicleRepository;
    }

    @Transactional
    public Vehicle createVehicle(CreateVehicleRequest request) {
        Vehicle vehicle = new Vehicle(request.getType(), request.getDirection());
        return vehicleRepository.save(vehicle);
    }

    @Transactional(readOnly = true)
    public List<Vehicle> getAllVehicles() {
        return vehicleRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Vehicle getVehicleById(Long id) {
        return vehicleRepository.findById(id)
                .orElseThrow(() -> new VehicleNotFoundException(id));
    }

    @Transactional
    public Vehicle updateVehicleStatus(Long id, VehicleStatus status) {
        Vehicle vehicle = getVehicleById(id);
        vehicle.setStatus(status);
        return vehicleRepository.save(vehicle);
    }

    @Transactional
    public void deleteAllVehicles() {
        vehicleRepository.deleteAll();
    }
}
