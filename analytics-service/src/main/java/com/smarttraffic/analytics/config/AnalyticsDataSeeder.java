package com.smarttraffic.analytics.config;

import com.smarttraffic.analytics.model.SimulationRunRecord;
import com.smarttraffic.analytics.repository.SimulationRunRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

@Configuration
@Profile("!test")
public class AnalyticsDataSeeder {

    @Bean
    CommandLineRunner seedDefaultRuns(SimulationRunRepository repository) {
        return args -> {
            if (repository.count() == 0) {
                repository.save(createRun("INT-01", "FIXED", "uneven", 60, 46, 23.4, 48.0, 13, 0.71));
                repository.save(createRun("INT-01", "ADAPTIVE", "uneven", 60, 65, 11.2, 24.5, 6, 0.91));
            }
        };
    }

    private SimulationRunRecord createRun(
            String code, String mode, String scenario, int dur, int throughput,
            double avgWait, double maxWait, int maxQ, double fairness) {
        SimulationRunRecord r = new SimulationRunRecord();
        r.setIntersectionCode(code);
        r.setControlMode(mode);
        r.setScenario(scenario);
        r.setDurationSeconds(dur);
        r.setTotalThroughput(throughput);
        r.setAvgWaitTimeSeconds(avgWait);
        r.setMaxWaitTimeSeconds(maxWait);
        r.setMaxQueueLength(maxQ);
        r.setFairnessIndex(fairness);
        return r;
    }
}
