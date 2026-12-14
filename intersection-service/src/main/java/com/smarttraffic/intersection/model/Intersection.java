package com.smarttraffic.intersection.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;

/**
 * Represents a 4-way signalized intersection managed by intersection-service.
 */
@Entity
@Table(name = "intersections")
public class Intersection extends BaseTrafficEntity {

    @Column(nullable = false, unique = true, length = 64)
    private String code;

    @Column(nullable = false, length = 120)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ControlMode controlMode = ControlMode.ADAPTIVE;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PhaseGroup activePhase = PhaseGroup.NORTH_SOUTH;

    @Column(nullable = false)
    private int minGreenSeconds = 8;

    @Column(nullable = false)
    private int maxGreenSeconds = 45;

    @Column(nullable = false)
    private double yellowSeconds = 3.5;

    @Column(nullable = false)
    private double allRedSeconds = 2.0;

    @Column(nullable = false)
    private boolean emergencyPreemptionActive = false;

    public Intersection() {
    }

    public Intersection(String code, String name, ControlMode controlMode) {
        this.code = code;
        this.name = name;
        this.controlMode = controlMode;
    }

    @Override
    public String getComponentSummary() {
        return String.format("Intersection[%s - %s, mode=%s, phase=%s]",
                code, name, controlMode, activePhase);
    }

    public void switchPhase(PhaseGroup nextPhase) {
        if (nextPhase == null) {
            throw new IllegalArgumentException("Target phase cannot be null");
        }
        this.activePhase = nextPhase;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public ControlMode getControlMode() {
        return controlMode;
    }

    public void setControlMode(ControlMode controlMode) {
        this.controlMode = controlMode;
    }

    public PhaseGroup getActivePhase() {
        return activePhase;
    }

    public void setActivePhase(PhaseGroup activePhase) {
        this.activePhase = activePhase;
    }

    public int getMinGreenSeconds() {
        return minGreenSeconds;
    }

    public void setMinGreenSeconds(int minGreenSeconds) {
        this.minGreenSeconds = minGreenSeconds;
    }

    public int getMaxGreenSeconds() {
        return maxGreenSeconds;
    }

    public void setMaxGreenSeconds(int maxGreenSeconds) {
        this.maxGreenSeconds = maxGreenSeconds;
    }

    public double getYellowSeconds() {
        return yellowSeconds;
    }

    public void setYellowSeconds(double yellowSeconds) {
        this.yellowSeconds = yellowSeconds;
    }

    public double getAllRedSeconds() {
        return allRedSeconds;
    }

    public void setAllRedSeconds(double allRedSeconds) {
        this.allRedSeconds = allRedSeconds;
    }

    public boolean isEmergencyPreemptionActive() {
        return emergencyPreemptionActive;
    }

    public void setEmergencyPreemptionActive(boolean emergencyPreemptionActive) {
        this.emergencyPreemptionActive = emergencyPreemptionActive;
    }
}
