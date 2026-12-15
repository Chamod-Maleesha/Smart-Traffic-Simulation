package com.smarttraffic.intersection.service;

import com.smarttraffic.intersection.dto.CreateIntersectionRequest;
import com.smarttraffic.intersection.dto.IntersectionResponse;
import com.smarttraffic.intersection.dto.PhaseAllocationRequest;
import com.smarttraffic.intersection.dto.PhaseAllocationResponse;
import com.smarttraffic.intersection.exception.DuplicateResourceException;
import com.smarttraffic.intersection.exception.ResourceNotFoundException;
import com.smarttraffic.intersection.model.ControlMode;
import com.smarttraffic.intersection.model.Intersection;
import com.smarttraffic.intersection.model.PhaseGroup;
import com.smarttraffic.intersection.repository.IntersectionRepository;
import com.smarttraffic.intersection.strategy.SignalTimingStrategy;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class IntersectionServiceImpl implements IntersectionService {

    private final IntersectionRepository repository;
    private final Map<ControlMode, SignalTimingStrategy> strategies;

    public IntersectionServiceImpl(
            IntersectionRepository repository,
            List<SignalTimingStrategy> strategyList) {
        this.repository = repository;
        this.strategies = new EnumMap<>(ControlMode.class);
        strategyList.forEach(s -> this.strategies.put(s.supportedMode(), s));
    }

    @Override
    public IntersectionResponse createIntersection(CreateIntersectionRequest request) {
        String code = request.code().trim().toUpperCase();
        if (repository.existsByCode(code)) {
            throw new DuplicateResourceException("Intersection already exists with code: " + code);
        }

        Intersection entity = new Intersection(code, request.name(), request.controlMode());
        if (request.minGreenSeconds() != null) {
            entity.setMinGreenSeconds(request.minGreenSeconds());
        }
        if (request.maxGreenSeconds() != null) {
            entity.setMaxGreenSeconds(request.maxGreenSeconds());
        }
        if (entity.getMinGreenSeconds() > entity.getMaxGreenSeconds()) {
            throw new IllegalArgumentException("minGreenSeconds cannot exceed maxGreenSeconds");
        }

        return IntersectionResponse.from(repository.save(entity));
    }

    @Override
    @Transactional(readOnly = true)
    public List<IntersectionResponse> getAllIntersections(ControlMode mode, String query) {
        String normalizedQuery = query == null ? "" : query.trim().toLowerCase();
        return repository.findAll().stream()
                .filter(i -> mode == null || i.getControlMode() == mode)
                .filter(i -> normalizedQuery.isEmpty()
                        || i.getCode().toLowerCase().contains(normalizedQuery)
                        || i.getName().toLowerCase().contains(normalizedQuery))
                .map(IntersectionResponse::from)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public IntersectionResponse getByCode(String code) {
        return IntersectionResponse.from(findEntityByCode(code));
    }

    @Override
    public IntersectionResponse updateControlMode(String code, ControlMode mode) {
        Intersection entity = findEntityByCode(code);
        entity.setControlMode(mode);
        return IntersectionResponse.from(repository.save(entity));
    }

    @Override
    public IntersectionResponse togglePhase(String code) {
        Intersection entity = findEntityByCode(code);
        PhaseGroup next = entity.getActivePhase() == PhaseGroup.NORTH_SOUTH
                ? PhaseGroup.EAST_WEST
                : PhaseGroup.NORTH_SOUTH;
        entity.switchPhase(next);
        return IntersectionResponse.from(repository.save(entity));
    }

    @Override
    public IntersectionResponse setEmergencyPreemption(String code, boolean active) {
        Intersection entity = findEntityByCode(code);
        entity.setEmergencyPreemptionActive(active);
        return IntersectionResponse.from(repository.save(entity));
    }

    @Override
    @Transactional(readOnly = true)
    public PhaseAllocationResponse calculateGreenAllocation(String code, PhaseAllocationRequest request) {
        Intersection entity = findEntityByCode(code);
        SignalTimingStrategy strategy = strategies.get(entity.getControlMode());
        if (strategy == null) {
            throw new IllegalStateException("No timing strategy configured for mode: " + entity.getControlMode());
        }

        boolean nsActive = entity.getActivePhase() == PhaseGroup.NORTH_SOUTH;
        double activeDemand = nsActive ? request.northSouthDemand() : request.eastWestDemand();
        double opposingDemand = nsActive ? request.eastWestDemand() : request.northSouthDemand();

        int greenSeconds = strategy.calculateGreenDurationSeconds(entity, activeDemand, opposingDemand);
        return new PhaseAllocationResponse(
                entity.getCode(),
                entity.getControlMode(),
                entity.getActivePhase(),
                greenSeconds
        );
    }

    @Override
    public void deleteByCode(String code) {
        Intersection entity = findEntityByCode(code);
        repository.delete(entity);
    }

    private Intersection findEntityByCode(String code) {
        String normalizedCode = code.trim().toUpperCase();
        return repository.findByCode(normalizedCode)
                .orElseThrow(() -> new ResourceNotFoundException("Intersection not found: " + normalizedCode));
    }
}
