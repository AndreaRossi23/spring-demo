package com.example.spring_course.kafka.model;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/**
 * Messaggio di integrazione inviato sul topic Kafka dei prodotti.
 * È un DTO indipendente dall'entità JPA: non vengono mai serializzati proxy Hibernate.
 */
public record ProductEvent(
        UUID eventId,
        ProductEventType eventType,
        Instant occurredAt,
        Long productId,
        String name,
        String category,
        BigDecimal price
) {
}
