package com.smarttraffic.trafficlight;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class TrafficLightServiceApplication {

	public static void main(String[] args) {
		SpringApplication.run(TrafficLightServiceApplication.class, args);
	}
}
