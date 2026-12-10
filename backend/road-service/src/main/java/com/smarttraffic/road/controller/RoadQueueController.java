package com.smarttraffic.road.controller;

import com.smarttraffic.road.dto.AddVehicleRequest;
import com.smarttraffic.road.dto.RoadStateResponse;

import com.smarttraffic.road.service.RoadQueueService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/roads")
public class RoadQueueController {

    private final RoadQueueService service;

    public RoadQueueController(
            RoadQueueService service) {

        this.service = service;
    }

    // Add vehicle API

    @PostMapping("/vehicles")
    @ResponseStatus(HttpStatus.CREATED)
    public RoadStateResponse addVehicle(
            @Valid @RequestBody
            AddVehicleRequest request) {

        return service.addVehicle(request);
    }

    // Road state API

    @GetMapping("/state")
    public RoadStateResponse getState() {

        return service.getState();
    }

    // Reset queues API

    @PostMapping("/reset")
    public RoadStateResponse resetQueues() {

        return service.resetQueues();
    }
}