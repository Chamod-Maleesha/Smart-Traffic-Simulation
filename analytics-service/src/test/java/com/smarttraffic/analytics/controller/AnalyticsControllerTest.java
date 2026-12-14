package com.smarttraffic.analytics.controller;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.smarttraffic.analytics.client.IntersectionMetadataClient;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AnalyticsControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private IntersectionMetadataClient intersectionMetadataClient;

    @Test
    void recordsRunAndExportsCsvViaRest() throws Exception {
        mockMvc.perform(post("/api/v1/analytics/runs")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "intersectionCode": "INT-99",
                                  "controlMode": "ADAPTIVE",
                                  "scenario": "heavy",
                                  "durationSeconds": 60,
                                  "totalThroughput": 70,
                                  "avgWaitTimeSeconds": 9.5,
                                  "maxWaitTimeSeconds": 20.0,
                                  "maxQueueLength": 5,
                                  "fairnessIndex": 0.92
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.controlMode").value("ADAPTIVE"));

        mockMvc.perform(get("/api/v1/analytics/runs/INT-99/export"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("INT-99,ADAPTIVE,heavy")));
    }
}
