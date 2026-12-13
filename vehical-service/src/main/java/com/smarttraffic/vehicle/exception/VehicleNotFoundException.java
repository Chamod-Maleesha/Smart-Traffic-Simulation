package com.smarttraffic.vehicle.exception;

public class VehicleNotFoundException extends RuntimeException {
    public VehicleNotFoundException(Long id) {
        super("No vehicle exists with the supplied ID: " + id);
    }
}
