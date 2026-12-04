package com.example.spring_course.kafka.producer;

import com.example.spring_course.kafka.model.ProductEvent;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
@ConditionalOnProperty(name = "app.kafka.enabled", havingValue = "true")
public class ProductEventKafkaPublisher {

    private static final Logger log = LoggerFactory.getLogger(ProductEventKafkaPublisher.class);

    private final KafkaTemplate<String, ProductEvent> kafkaTemplate;
    private final String topicName;

    public ProductEventKafkaPublisher(
            KafkaTemplate<String, ProductEvent> kafkaTemplate,
            @Value("${app.kafka.topic.product-events}") String topicName) {
        this.kafkaTemplate = kafkaTemplate;
        this.topicName = topicName;
    }

    /**
     * L'evento viene inoltrato a Kafka solo dopo il commit della transazione PostgreSQL.
     * La key è il productId: tutti gli eventi dello stesso prodotto finiscono nella stessa
     * partizione e mantengono il loro ordine relativo.
     */
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publish(ProductEvent event) {
        String key = event.productId().toString();

        kafkaTemplate.send(topicName, key, event)
                .whenComplete((result, exception) -> {
                    if (exception != null) {
                        log.error("Kafka publish failed: topic={}, productId={}, eventId={}",
                                topicName, event.productId(), event.eventId(), exception);
                        return;
                    }

                    var metadata = result.getRecordMetadata();
                    log.info("Kafka event published: topic={}, partition={}, offset={}, key={}, type={}",
                            metadata.topic(), metadata.partition(), metadata.offset(),
                            key, event.eventType());
                });
    }
}
