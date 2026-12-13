// Defines the package for intersection controller test classes.
package com.smarttraffic.intersection.controller;

// Imports static methods used to perform HTTP GET and POST requests in tests.
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

// Imports static methods used to validate JSON responses and HTTP status codes.
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class IntersectionControllerTest {
    // Injects MockMvc to perform HTTP requests without starting a real server.
    @Autowired
    private MockMvc mockMvc;
    // Tests creating an intersection and retrieving it through REST API endpoints.
    @Test
    void createsAndFetchesIntersectionViaRest() throws Exception {

        // Sends a POST request to create a new intersection.
        mockMvc.perform(post("/api/v1/intersections")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "code": "INT-99",
                                  "name": "Test Junction",
                                  "controlMode": "ADAPTIVE",
                                  "minGreenSeconds": 8,
                                  "maxGreenSeconds": 45
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value("INT-99"));
// Sends a GET request to retrieve the intersection using its code.
        mockMvc.perform(get("/api/v1/intersections/INT-99"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Test Junction"));
        // Sends a GET request to search intersections by control mode and name.
        mockMvc.perform(get("/api/v1/intersections?mode=ADAPTIVE&query=Junction"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].code").value("INT-99"));
    }

    // Tests whether the API rejects invalid intersection data with HTTP 400 Bad Request.
    @Test
    void rejectsInvalidPayloadWith400() throws Exception {

        // Sends a POST request with invalid intersection data.
        mockMvc.perform(post("/api/v1/intersections")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\": \"\", \"name\": \"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"));
    }
}