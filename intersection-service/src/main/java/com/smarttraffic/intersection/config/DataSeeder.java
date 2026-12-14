package com.smarttraffic.intersection.config;

import com.smarttraffic.intersection.model.ControlMode;
import com.smarttraffic.intersection.model.Intersection;
import com.smarttraffic.intersection.repository.IntersectionRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;


@Configuration
@Profile("!test")
public class DataSeeder {


    @Bean
    CommandLineRunner seedDefaultIntersections(IntersectionRepository repository) {
        return args -> {
            if (!repository.existsByCode("INT-01")) {
                repository.save(new Intersection("INT-01", "Main & 4th Ave (Primary)", ControlMode.ADAPTIVE));
            }
            if (!repository.existsByCode("INT-02")) {
                repository.save(new Intersection("INT-02", "Oak & Pine (Fixed Baseline)", ControlMode.FIXED));
            }
        };
    }
}
