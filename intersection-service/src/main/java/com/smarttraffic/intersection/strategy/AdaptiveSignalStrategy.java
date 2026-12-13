package com.smarttraffic.intersection.strategy;

import com.smarttraffic.intersection.model.ControlMode;
import com.smarttraffic.intersection.model.Intersection;
import org.springframework.stereotype.Component;

@Component
public class AdaptiveSignalStrategy implements SignalTimingStrategy {

    @Override
    public ControlMode supportedMode() {
        return ControlMode.ADAPTIVE;
    }

    @Override
    public int calculateGreenDurationSeconds(Intersection intersection, double activeDemandScore, double opposingDemandScore) {
        int minGreen = intersection.getMinGreenSeconds();
        int maxGreen = intersection.getMaxGreenSeconds();
        double totalDemand = Math.max(1.0, activeDemandScore + opposingDemandScore);
        double ratio = Math.max(0.0, activeDemandScore) / totalDemand;
        int computed = (int) Math.round(minGreen + ratio * (maxGreen - minGreen));
        return Math.max(minGreen, Math.min(maxGreen, computed));
    }
}
