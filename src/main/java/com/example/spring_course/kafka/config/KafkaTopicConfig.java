package com.example.spring_course.kafka.config;

import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

@Configuration
@ConditionalOnProperty(name = "app.kafka.enabled", havingValue = "true")
public class KafkaTopicConfig {

    /**
     * Topic dimostrativo a tre partizioni: il numero corrisponde alla concurrency
     * configurata per il listener nel profilo applicativo.
     * Una replica è sufficiente per il broker locale singolo, non per produzione.
     */
    @Bean
    public NewTopic productEventsTopic(
            @Value("${app.kafka.topic.product-events}") String topicName) {
        return TopicBuilder.name(topicName)
                .partitions(3)
                .replicas(1)
                .build();
    }
}
