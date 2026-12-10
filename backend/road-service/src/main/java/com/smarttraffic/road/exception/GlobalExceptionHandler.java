package com.smarttraffic.road.exception;

import org.springframework.http.ResponseEntity;

import org.springframework.http.converter
        .HttpMessageNotReadableException;

import org.springframework.web.bind
        .MethodArgumentNotValidException;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>>
    handleStatus(ResponseStatusException exception) {

        String error =
                exception.getStatusCode().value() == 409
                        ? "CONFLICT"
                        : "REQUEST_ERROR";

        String message = exception.getReason() == null
                ? "Request failed"
                : exception.getReason();

        return ResponseEntity
                .status(exception.getStatusCode())
                .body(Map.of(
                        "error", error,
                        "message", message
                ));
    }

    @ExceptionHandler(
            MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>>
    handleValidation(
            MethodArgumentNotValidException exception) {

        var error = exception.getBindingResult()
                .getFieldError();

        String message = error == null
                ? "Invalid request"
                : error.getField() + ": "
                + error.getDefaultMessage();

        return ResponseEntity
                .badRequest()
                .body(Map.of(
                        "error", "VALIDATION_ERROR",
                        "message", message
                ));
    }

    @ExceptionHandler(
            HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>>
    handleInvalidJson(
            HttpMessageNotReadableException exception) {

        return ResponseEntity
                .badRequest()
                .body(Map.of(
                        "error", "INVALID_REQUEST",
                        "message",
                        "Invalid JSON, direction or vehicle type"
                ));
    }
}