package com.smarttraffic.intersection.strategy;

import com.smarttraffic.intersection.model.ControlMode;
import com.smarttraffic.intersection.model.Intersection;
import org.springframework.stereotype.Component;

@Component
public class FixedTimeSignalStrategy implements SignalTimingStrategy {

    private static final int DEFAULT_FIXED_GREEN_SECONDS = 25;

    @Override
    public ControlMode supportedMode() {
        return ControlMode.FIXED;
    }

    @Override
    public int calculateGreenDurationSeconds(Intersection intersection, double activeDemandScore, double opposingDemandScore) {
        return Math.max(intersection.getMinGreenSeconds(),
                Math.min(intersection.getMaxGreenSeconds(), DEFAULT_FIXED_GREEN_SECONDS));
    }
}
