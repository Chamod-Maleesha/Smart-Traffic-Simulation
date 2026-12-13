package com.smarttraffic.intersection.controller;

import com.smarttraffic.intersection.dto.CreateIntersectionRequest;
import com.smarttraffic.intersection.dto.IntersectionResponse;
import com.smarttraffic.intersection.dto.PhaseAllocationRequest;
import com.smarttraffic.intersection.dto.PhaseAllocationResponse;
import com.smarttraffic.intersection.model.ControlMode;
import com.smarttraffic.intersection.service.IntersectionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/intersections")
@CrossOrigin(origins = "*")
@Tag(name = "Intersections", description = "4-Way Signalized Intersection Control & Phase Allocation API")
public class IntersectionController {

    private final IntersectionService service;

    public IntersectionController(IntersectionService service) {
        this.service = service;
    }

    @PostMapping
    @Operation(summary = "Register a new 4-way intersection")
    public ResponseEntity<IntersectionResponse> create(@Valid @RequestBody CreateIntersectionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createIntersection(request));
    }

    @GetMapping
    @Operation(summary = "List all registered intersections (with optional mode and keyword filter)")
    public ResponseEntity<List<IntersectionResponse>> listAll(
            @RequestParam(required = false) ControlMode mode,
            @RequestParam(required = false) String query) {
        return ResponseEntity.ok(service.getAllIntersections(mode, query));
    }

    @GetMapping("/{code}")
    @Operation(summary = "Get intersection details by code")
    public ResponseEntity<IntersectionResponse> getByCode(@PathVariable String code) {
        return ResponseEntity.ok(service.getByCode(code));
    }

    @PatchMapping("/{code}/mode")
    @Operation(summary = "Switch intersection control mode (ADAPTIVE or FIXED)")
    public ResponseEntity<IntersectionResponse> updateMode(
            @PathVariable String code,
            @RequestParam ControlMode mode) {
        return ResponseEntity.ok(service.updateControlMode(code, mode));
    }

    @PostMapping("/{code}/phase/switch")
    @Operation(summary = "Manually toggle active signal phase between NORTH_SOUTH and EAST_WEST")
    public ResponseEntity<IntersectionResponse> switchPhase(@PathVariable String code) {
        return ResponseEntity.ok(service.togglePhase(code));
    }

    @PatchMapping("/{code}/emergency")
    @Operation(summary = "Activate or clear emergency vehicle preemption")
    public ResponseEntity<IntersectionResponse> setEmergency(
            @PathVariable String code,
            @RequestParam boolean active) {
        return ResponseEntity.ok(service.setEmergencyPreemption(code, active));
    }

    @PostMapping("/{code}/allocate-green")
    @Operation(summary = "Compute green duration using the active polymorphic SignalTimingStrategy")
    public ResponseEntity<PhaseAllocationResponse> allocateGreen(
            @PathVariable String code,
            @Valid @RequestBody PhaseAllocationRequest request) {
        return ResponseEntity.ok(service.calculateGreenAllocation(code, request));
    }

    @DeleteMapping("/{code}")
    @Operation(summary = "Delete an intersection by code")
    public ResponseEntity<Void> delete(@PathVariable String code) {
        service.deleteByCode(code);
        return ResponseEntity.noContent().build();
    }
}
