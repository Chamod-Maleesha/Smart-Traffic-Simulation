package com.smarttraffic.analytics.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

@Entity
@Table(name = "simulation_runs")
public class SimulationRunRecord extends BaseAnalyticsRecord {

    @Column(nullable = false, length = 32)
    private String controlMode; // ADAPTIVE or FIXED

    @Column(nullable = false, length = 40)
    private String scenario;

    @Column(nullable = false)
    private int durationSeconds;

    @Column(nullable = false)
    private int totalThroughput;

    @Column(nullable = false)
    private double avgWaitTimeSeconds;

    @Column(nullable = false)
    private double maxWaitTimeSeconds;

    @Column(nullable = false)
    private int maxQueueLength;

    @Column(nullable = false)
    private double fairnessIndex;

    @Override
    public double computeEfficiencyScore() {
        double throughputFactor = durationSeconds > 0 ? (double) totalThroughput / durationSeconds : 0.0;
        double waitPenalty = 1.0 / (1.0 + Math.max(0.0, avgWaitTimeSeconds) / 10.0);
        return Math.round(throughputFactor * waitPenalty * Math.max(0.1, fairnessIndex) * 1000.0) / 10.0;
    }

    public String getControlMode() {
        return controlMode;
    }

    public void setControlMode(String controlMode) {
        this.controlMode = controlMode;
    }

    public String getScenario() {
        return scenario;
    }

    public void setScenario(String scenario) {
        this.scenario = scenario;
    }

    public int getDurationSeconds() {
        return durationSeconds;
    }

    public void setDurationSeconds(int durationSeconds) {
        this.durationSeconds = durationSeconds;
    }

    public int getTotalThroughput() {
        return totalThroughput;
    }

    public void setTotalThroughput(int totalThroughput) {
        this.totalThroughput = totalThroughput;
    }

    public double getAvgWaitTimeSeconds() {
        return avgWaitTimeSeconds;
    }

    public void setAvgWaitTimeSeconds(double avgWaitTimeSeconds) {
        this.avgWaitTimeSeconds = avgWaitTimeSeconds;
    }

    public double getMaxWaitTimeSeconds() {
        return maxWaitTimeSeconds;
    }

    public void setMaxWaitTimeSeconds(double maxWaitTimeSeconds) {
        this.maxWaitTimeSeconds = maxWaitTimeSeconds;
    }

    public int getMaxQueueLength() {
        return maxQueueLength;
    }

    public void setMaxQueueLength(int maxQueueLength) {
        this.maxQueueLength = maxQueueLength;
    }

    public double getFairnessIndex() {
        return fairnessIndex;
    }

    public void setFairnessIndex(double fairnessIndex) {
        this.fairnessIndex = fairnessIndex;
    }
}
