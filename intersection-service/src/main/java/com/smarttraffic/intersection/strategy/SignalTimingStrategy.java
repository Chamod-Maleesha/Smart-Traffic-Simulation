package com.smarttraffic.intersection.strategy;

import com.smarttraffic.intersection.model.ControlMode;
import com.smarttraffic.intersection.model.Intersection;

/**
 * Strategy interface demonstrating OOP Polymorphism for computing
 * green-phase durations under different signal control modes.
 */
public interface SignalTimingStrategy {

    ControlMode supportedMode();

    int calculateGreenDurationSeconds(Intersection intersection, double activeDemandScore, double opposingDemandScore);
}
