package com.smarttraffic.trafficlight.controller;

import com.smarttraffic.trafficlight.dto.EmergencyOverrideRequest;
import com.smarttraffic.trafficlight.model.TrafficSignal;
import com.smarttraffic.trafficlight.service.TrafficLightService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/traffic-lights")
public class TrafficLightController {

    private final TrafficLightService trafficLightService;

    public TrafficLightController(TrafficLightService trafficLightService) {
        this.trafficLightService = trafficLightService;
    }

    @GetMapping("/current")
    public ResponseEntity<TrafficSignal> getCurrentSignal() {
        return ResponseEntity.ok(trafficLightService.getCurrentSignal());
    }

    @PostMapping("/tick")
    public ResponseEntity<TrafficSignal> manualTick() {
        return ResponseEntity.ok(trafficLightService.tickOnce());
    }

    @PostMapping("/emergency")
    public ResponseEntity<TrafficSignal> triggerEmergency(@Valid @RequestBody EmergencyOverrideRequest request) {
        return ResponseEntity.ok(trafficLightService.activateEmergency(request));
    }

    @PostMapping("/reset")
    public ResponseEntity<TrafficSignal> resetSignal() {
        return ResponseEntity.ok(trafficLightService.resetSignal());
    }
}
