package com.smarttraffic.trafficlight.service;

import com.smarttraffic.trafficlight.dto.EmergencyOverrideRequest;
import com.smarttraffic.trafficlight.model.Direction;
import com.smarttraffic.trafficlight.model.SignalPhase;
import com.smarttraffic.trafficlight.model.TrafficSignal;
import com.smarttraffic.trafficlight.repository.TrafficSignalRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TrafficLightService {

    private final TrafficSignalRepository repository;

    @Value("${traffic.signal.green-duration:10}")
    private int greenDuration;

    @Value("${traffic.signal.yellow-duration:3}")
    private int yellowDuration;

    @Value("${traffic.signal.all-red-duration:2}")
    private int allRedDuration;

    @Value("${traffic.signal.emergency-hold-duration:8}")
    private int emergencyHoldDuration;

    public TrafficLightService(TrafficSignalRepository repository) {
        this.repository = repository;
    }

    @PostConstruct
    @Transactional
    public void initDefaultSignal() {
        if (repository.count() == 0) {
            TrafficSignal initial = new TrafficSignal(
                    SignalPhase.NORTH_SOUTH_GREEN,
                    "NORTH,SOUTH",
                    "NONE",
                    greenDuration
            );
            repository.save(initial);
        }
    }

    @Transactional(readOnly = true)
    public TrafficSignal getCurrentSignal() {
        return repository.findAll().stream()
                .findFirst()
                .orElseGet(() -> {
                    initDefaultSignal();
                    return repository.findAll().get(0);
                });
    }

    @Scheduled(fixedRate = 1000)
    @Transactional
    public void autoTick() {
        tickOnce();
    }

    @Transactional
    public TrafficSignal tickOnce() {
        TrafficSignal signal = getCurrentSignal();

        if (signal.getRemainingTime() > 1) {
            signal.setRemainingTime(signal.getRemainingTime() - 1);
            return repository.save(signal);
        }

        // Phase timer reached 0 -> transition safely to next phase
        switch (signal.getCurrentPhase()) {
            case NORTH_SOUTH_GREEN -> {
                signal.setCurrentPhase(SignalPhase.NORTH_SOUTH_YELLOW);
                signal.setGreenDirections("NONE");
                signal.setYellowDirections("NORTH,SOUTH");
                signal.setRemainingTime(yellowDuration);
            }
            case NORTH_SOUTH_YELLOW -> {
                signal.setCurrentPhase(SignalPhase.ALL_RED_1);
                signal.setGreenDirections("NONE");
                signal.setYellowDirections("NONE");
                signal.setRemainingTime(allRedDuration);
            }
            case ALL_RED_1 -> {
                signal.setCurrentPhase(SignalPhase.EAST_WEST_GREEN);
                signal.setGreenDirections("EAST,WEST");
                signal.setYellowDirections("NONE");
                signal.setRemainingTime(greenDuration);
            }
            case EAST_WEST_GREEN -> {
                signal.setCurrentPhase(SignalPhase.EAST_WEST_YELLOW);
                signal.setGreenDirections("NONE");
                signal.setYellowDirections("EAST,WEST");
                signal.setRemainingTime(yellowDuration);
            }
            case EAST_WEST_YELLOW -> {
                signal.setCurrentPhase(SignalPhase.ALL_RED_2);
                signal.setGreenDirections("NONE");
                signal.setYellowDirections("NONE");
                signal.setRemainingTime(allRedDuration);
            }
            case ALL_RED_2 -> {
                signal.setCurrentPhase(SignalPhase.NORTH_SOUTH_GREEN);
                signal.setGreenDirections("NORTH,SOUTH");
                signal.setYellowDirections("NONE");
                signal.setRemainingTime(greenDuration);
            }
            case EMERGENCY_OVERRIDE -> {
                clearEmergencyFields(signal);
                signal.setCurrentPhase(SignalPhase.ALL_RED_1);
                signal.setGreenDirections("NONE");
                signal.setYellowDirections("NONE");
                signal.setRemainingTime(allRedDuration);
            }
        }

        return repository.save(signal);
    }

    @Transactional
    public TrafficSignal activateEmergency(EmergencyOverrideRequest request) {
        TrafficSignal signal = getCurrentSignal();
        Direction dir = request.getDirection();

        signal.setCurrentPhase(SignalPhase.EMERGENCY_OVERRIDE);
        signal.setGreenDirections(dir.name());
        signal.setYellowDirections("NONE");
        signal.setRemainingTime(emergencyHoldDuration);
        signal.setEmergencyActive(true);
        signal.setPriorityDirection(dir);
        signal.setPriorityVehicleType(request.getVehicleType());

        return repository.save(signal);
    }

    @Transactional
    public TrafficSignal resetSignal() {
        TrafficSignal signal = getCurrentSignal();
        clearEmergencyFields(signal);
        signal.setCurrentPhase(SignalPhase.NORTH_SOUTH_GREEN);
        signal.setGreenDirections("NORTH,SOUTH");
        signal.setYellowDirections("NONE");
        signal.setRemainingTime(greenDuration);
        return repository.save(signal);
    }

    private void clearEmergencyFields(TrafficSignal signal) {
        signal.setEmergencyActive(false);
        signal.setPriorityDirection(null);
        signal.setPriorityVehicleType(null);
    }
}
