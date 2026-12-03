package com.smarttraffic.road.controller;

import com.smarttraffic.road.dto.EnqueueRequest;
import com.smarttraffic.road.model.Direction;
import com.smarttraffic.road.model.RoadQueueEntry;
import com.smarttraffic.road.service.RoadQueueService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/roads")
public class RoadQueueController {

    private final RoadQueueService roadQueueService;

    public RoadQueueController(RoadQueueService roadQueueService) {
        this.roadQueueService = roadQueueService;
    }

    @PostMapping("/enqueue")
    public ResponseEntity<RoadQueueEntry> enqueue(@Valid @RequestBody EnqueueRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(roadQueueService.enqueueVehicle(request));
    }

    @GetMapping("/queues")
    public ResponseEntity<Map<Direction, List<RoadQueueEntry>>> getAllQueues() {
        return ResponseEntity.ok(roadQueueService.getAllQueues());
    }

    @GetMapping("/queues/{direction}")
    public ResponseEntity<List<RoadQueueEntry>> getQueueByDirection(@PathVariable Direction direction) {
        return ResponseEntity.ok(roadQueueService.getQueueByDirection(direction));
    }

    @PostMapping("/queues/{direction}/release")
    public ResponseEntity<RoadQueueEntry> releaseNext(@PathVariable Direction direction) {
        return ResponseEntity.ok(roadQueueService.releaseNextVehicle(direction));
    }

    @DeleteMapping("/queues")
    public ResponseEntity<Map<String, String>> clearQueues() {
        roadQueueService.clearAllQueues();
        return ResponseEntity.ok(Map.of("message", "All road queues cleared."));
    }
}
