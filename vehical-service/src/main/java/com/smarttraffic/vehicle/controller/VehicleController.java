package com.smarttraffic.vehicle.controller;

import com.smarttraffic.vehicle.dto.CreateVehicleRequest;
import com.smarttraffic.vehicle.dto.UpdateVehicleStatusRequest;
import com.smarttraffic.vehicle.model.Vehicle;
import com.smarttraffic.vehicle.service.VehicleService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/vehicles")
public class VehicleController {

    private final VehicleService vehicleService;

    public VehicleController(VehicleService vehicleService) {
        this.vehicleService = vehicleService;
    }

    @PostMapping
    public ResponseEntity<Vehicle> createVehicle(@Valid @RequestBody CreateVehicleRequest request) {
        Vehicle created = vehicleService.createVehicle(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    public ResponseEntity<List<Vehicle>> getAllVehicles() {
        return ResponseEntity.ok(vehicleService.getAllVehicles());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Vehicle> getVehicleById(@PathVariable Long id) {
        return ResponseEntity.ok(vehicleService.getVehicleById(id));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<Vehicle> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateVehicleStatusRequest request) {
        return ResponseEntity.ok(vehicleService.updateVehicleStatus(id, request.getStatus()));
    }

    @DeleteMapping
    public ResponseEntity<Map<String, String>> deleteAllVehicles() {
        vehicleService.deleteAllVehicles();
        return ResponseEntity.ok(Map.of("message", "All vehicle records cleared."));
    }
}
