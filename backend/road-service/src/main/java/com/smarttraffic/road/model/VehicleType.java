package com.smarttraffic.road.model;

public enum VehicleType {

    CAR,
    BUS,
    MOTORCYCLE,
    AMBULANCE,
    FIRE_TRUCK;

    public boolean isEmergency() {

        return this == AMBULANCE
                || this == FIRE_TRUCK;
    }
}