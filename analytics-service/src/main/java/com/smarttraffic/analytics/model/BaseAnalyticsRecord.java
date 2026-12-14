package com.smarttraffic.analytics.model;

import jakarta.persistence.Column;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.PrePersist;
import java.time.Instant;

/**
 * Abstract base entity for persisted analytics and benchmark records.
 */
@MappedSuperclass
public abstract class BaseAnalyticsRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 64)
    private String intersectionCode;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = Instant.now();
    }

    public abstract double computeEfficiencyScore();

    public Long getId() {
        return id;
    }

    public String getIntersectionCode() {
        return intersectionCode;
    }

    public void setIntersectionCode(String intersectionCode) {
        this.intersectionCode = intersectionCode;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
