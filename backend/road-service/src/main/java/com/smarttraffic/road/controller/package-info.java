package com.smarttraffic.roadservice.controller;

import com.smarttraffic.roadservice.dto.AdvanceRoadRequest;
import com.smarttraffic.roadservice.dto.AdvanceRoadResponse;
import com.smarttraffic.roadservice.service.RoadMovementService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/roads")
public class RoadMovementController {

    private final RoadMovementService service;

    public RoadMovementController(RoadMovementService service) {
        this.service = service;
    }

    @PostMapping("/advance")
    public AdvanceRoadResponse advance(
            @Valid @RequestBody AdvanceRoadRequest request) {
        return service.advance(request);
    }
}
