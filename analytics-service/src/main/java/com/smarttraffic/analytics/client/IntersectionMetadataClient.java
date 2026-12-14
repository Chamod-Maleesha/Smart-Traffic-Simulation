package com.smarttraffic.analytics.client;

import java.util.Map;
import java.util.Optional;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * Queries intersection-service via Eureka to enrich analytics reports
 * with live intersection metadata.
 */
@Component
public class IntersectionMetadataClient {

    private final RestClient restClient;

    public IntersectionMetadataClient(RestClient.Builder restClientBuilder) {
        this.restClient = restClientBuilder.baseUrl("http://intersection-service").build();
    }

    @SuppressWarnings("unchecked")
    public Optional<String> fetchIntersectionName(String intersectionCode) {
        try {
            Map<String, Object> response = restClient.get()
                    .uri("/api/v1/intersections/{code}", intersectionCode)
                    .retrieve()
                    .body(Map.class);
            if (response != null && response.get("name") != null) {
                return Optional.of(response.get("name").toString());
            }
        } catch (RestClientException ignored) {
            // Graceful fallback when intersection-service is offline or code is unregistered
        }
        return Optional.empty();
    }
}
