package com.smarttraffic.road.model;

public enum VehicleType {
    CAR,
    BUS,
    MOTORCYCLE,
    AMBULANCE,
    FIRE_TRUCK;

    public boolean isEmergencyType() {
        return this == AMBULANCE || this == FIRE_TRUCK;
    }
}
