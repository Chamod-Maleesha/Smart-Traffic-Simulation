package com.smarttraffic.intersection.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class IntersectionControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void createsAndFetchesIntersectionViaRest() throws Exception {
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

        mockMvc.perform(get("/api/v1/intersections/INT-99"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Test Junction"));

        mockMvc.perform(get("/api/v1/intersections?mode=ADAPTIVE&query=Junction"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].code").value("INT-99"));
    }

    @Test
    void rejectsInvalidPayloadWith400() throws Exception {
        mockMvc.perform(post("/api/v1/intersections")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\": \"\", \"name\": \"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"));
    }
}
