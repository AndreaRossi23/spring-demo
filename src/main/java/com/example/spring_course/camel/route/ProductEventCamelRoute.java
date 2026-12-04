package com.example.spring_course.camel.route;

import com.example.spring_course.kafka.model.ProductEvent;
import org.apache.camel.Exchange;
import org.apache.camel.LoggingLevel;
import org.apache.camel.builder.RouteBuilder;
import org.apache.camel.model.dataformat.JsonLibrary;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * Esempio didattico di integrazione: legge il topic degli eventi prodotto,
 * deserializza il JSON e applica un Content-Based Router in base al tipo evento.
 *
 * Il gruppo Camel è distinto da quello del consumer Spring Kafka: entrambi
 * ricevono quindi una copia indipendente degli stessi record.
 */
@Component
@ConditionalOnProperty(name = "app.camel.enabled", havingValue = "true")
public class ProductEventCamelRoute extends RouteBuilder {

    @Override
    public void configure() {
        // Esempio didattico: 2 tentativi aggiuntivi, poi messaggio originale
        // scritto in un file di errore locale (non è un Kafka Dead Letter Topic).
        errorHandler(deadLetterChannel(
                "file:{{app.camel.audit-directory}}/errors?fileName=camel-errors.log&fileExist=Append")
                .useOriginalMessage()
                .maximumRedeliveries(2)
                .redeliveryDelay(1_000)
                .useExponentialBackOff()
                .backOffMultiplier(2));

        from("kafka:{{app.kafka.topic.product-events}}"
                + "?brokers={{spring.kafka.bootstrap-servers}}"
                + "&groupId={{app.camel.kafka.group-id}}"
                + "&autoOffsetReset=earliest"
                + "&keyDeserializer=org.apache.kafka.common.serialization.StringDeserializer"
                + "&valueDeserializer=org.apache.kafka.common.serialization.StringDeserializer"
                + "&consumersCount=1")
                .routeId("product-events-content-based-router")
                .log(LoggingLevel.INFO, "Camel received raw ProductEvent JSON: ${body}")
                .unmarshal().json(JsonLibrary.Jackson, ProductEvent.class)
                .process(exchange -> {
                    ProductEvent event = exchange.getMessage().getBody(ProductEvent.class);
                    exchange.getMessage().setHeader("camelEventType", event.eventType().name());
                    exchange.getMessage().setHeader("productId", event.productId());
                    exchange.getMessage().setHeader("eventId", event.eventId());
                    exchange.getMessage().setHeader(
                            Exchange.FILE_NAME,
                            event.productId() + "-" + event.eventId() + ".json");
                })
                .choice()
                    .when(header("camelEventType").isEqualTo("CREATED"))
                        .log(LoggingLevel.INFO,
                                "Camel routing CREATED event for product ${header.productId}")
                        .marshal().json(JsonLibrary.Jackson)
                        .to("file:{{app.camel.audit-directory}}/created?fileExist=Override")
                    .when(header("camelEventType").isEqualTo("UPDATED"))
                        .log(LoggingLevel.INFO,
                                "Camel routing UPDATED event for product ${header.productId}")
                        .marshal().json(JsonLibrary.Jackson)
                        .to("file:{{app.camel.audit-directory}}/updated?fileExist=Override")
                    .when(header("camelEventType").isEqualTo("DELETED"))
                        .log(LoggingLevel.INFO,
                                "Camel routing DELETED event for product ${header.productId}")
                        .marshal().json(JsonLibrary.Jackson)
                        .to("file:{{app.camel.audit-directory}}/deleted?fileExist=Override")
                    .otherwise()
                        .log(LoggingLevel.WARN,
                                "Unknown ProductEvent type '${header.camelEventType}' for product ${header.productId}")
                        .marshal().json(JsonLibrary.Jackson)
                        .to("file:{{app.camel.audit-directory}}/unknown?fileExist=Override")
                .end();
    }
}
