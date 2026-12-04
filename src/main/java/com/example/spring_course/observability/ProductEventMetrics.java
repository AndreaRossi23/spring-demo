package com.example.spring_course.observability;

import com.example.spring_course.kafka.model.ProductEvent;
import io.micrometer.core.instrument.MeterRegistry;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Metriche di dominio: conta gli eventi prodotto soltanto dopo il commit DB.
 * Il tag event_type ha cardinalita' limitata (CREATED, UPDATED, DELETED).
 */
@Component
public class ProductEventMetrics {

    private final MeterRegistry meterRegistry;

    public ProductEventMetrics(MeterRegistry meterRegistry) {
        this.meterRegistry = meterRegistry;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void countCommittedProductEvent(ProductEvent event) {
        meterRegistry.counter(
                "spring.course.product.events",
                "event_type", event.eventType().name()
        ).increment();
    }
}
