package com.smarttraffic.intersection.service;

import com.smarttraffic.intersection.dto.CreateIntersectionRequest;
import com.smarttraffic.intersection.dto.IntersectionResponse;
import com.smarttraffic.intersection.dto.PhaseAllocationRequest;
import com.smarttraffic.intersection.dto.PhaseAllocationResponse;
import com.smarttraffic.intersection.model.ControlMode;
import java.util.List;

public interface IntersectionService {

    IntersectionResponse createIntersection(CreateIntersectionRequest request);

    List<IntersectionResponse> getAllIntersections(ControlMode mode, String query);

    IntersectionResponse getByCode(String code);

    IntersectionResponse updateControlMode(String code, ControlMode mode);

    IntersectionResponse togglePhase(String code);

    IntersectionResponse setEmergencyPreemption(String code, boolean active);

    PhaseAllocationResponse calculateGreenAllocation(String code, PhaseAllocationRequest request);

    void deleteByCode(String code);
}
