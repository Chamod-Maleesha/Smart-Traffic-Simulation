package com.smarttraffic.intersection.repository;

import com.smarttraffic.intersection.model.Intersection;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface IntersectionRepository extends JpaRepository<Intersection, Long> {

    Optional<Intersection> findByCode(String code);

    boolean existsByCode(String code);
}
