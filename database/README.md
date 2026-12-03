# Database Layer – Smart Traffic Simulation

This folder contains the database configurations, JPA models, and SQL schemas for the three independent Spring Boot microservices:

* **Vehicle Service (`8081`)**: `jdbc:h2:file:./data/vehicle_db` (`vehicles` table)
* **Traffic Light Service (`8082`)**: `jdbc:h2:file:./data/traffic_light_db` (`traffic_signals` table)
* **Road Service (`8083`)**: `jdbc:h2:file:./data/road_db` (`road_queue_entries` table)
