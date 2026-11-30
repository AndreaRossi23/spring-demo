package com.example.spring_course.kafka.consumer;

import com.example.spring_course.kafka.model.ProductEvent;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "app.kafka.enabled", havingValue = "true")
public class ProductEventKafkaConsumer {

    private static final Logger log = LoggerFactory.getLogger(ProductEventKafkaConsumer.class);

    @KafkaListener(topics = "${app.kafka.topic.product-events}")
    public void consume(ConsumerRecord<String, ProductEvent> record) {
        ProductEvent event = record.value();

        log.info("Kafka event received: topic={}, partition={}, offset={}, key={}, " +
                        "eventId={}, type={}, productId={}, name={}, category={}, price={}",
                record.topic(), record.partition(), record.offset(), record.key(),
                event.eventId(), event.eventType(), event.productId(), event.name(),
                event.category(), event.price());
    }
}
