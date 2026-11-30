# Apache Kafka - lezione e implementazione nel progetto `spring-course`

Questa lezione introduce Apache Kafka e lo integra nel CRUD prodotti già presente nel repository. L'obiettivo non è creare una seconda applicazione: si parte da `ProductController` e `ProductService`, si pubblica un evento quando un prodotto viene creato, modificato o eliminato e lo si riceve con un consumer Kafka.

La lezione è pensata per circa 2 ore. Avro e Schema Registry sono esclusi: costituiscono un possibile approfondimento successivo.

## 1. Obiettivi didattici

Al termine della lezione lo studente dovrebbe saper:

- spiegare quando scegliere una chiamata REST e quando una comunicazione tramite eventi;
- riconoscere broker, topic, partition, offset, producer e consumer;
- spiegare il ruolo della key e del consumer group;
- avviare un broker Kafka locale con Docker Compose;
- pubblicare un evento JSON da Spring Boot con `KafkaTemplate`;
- consumare un evento con `@KafkaListener`;
- riconoscere i limiti di una semplice pubblicazione asincrona e sapere quando serve un Outbox Pattern.

## 2. Il problema che risolviamo nel progetto

Il progetto ha già un'API REST per i prodotti:

- `ProductController` espone gli endpoint `/api/products`;
- `ProductService` contiene la logica applicativa;
- `ProductRepository` persiste le entità `Product` su PostgreSQL;
- `ProductRequest` e `ProductResponse` sono i DTO esposti dall'API.

Con una normale chiamata REST, il client invia una richiesta e aspetta la risposta del server. È il modello corretto quando il client ha bisogno del risultato immediato, ad esempio per ricevere il prodotto appena creato.

Ma immaginiamo che, dopo la creazione di un prodotto, altri sistemi debbano aggiornare un catalogo di ricerca, inviare una notifica o aggiornare statistiche. Non è necessario che il client aspetti il completamento di tutte queste attività. Possiamo quindi pubblicare un evento `ProductEvent` e lasciare che uno o più consumer lo elaborino indipendentemente.

Il flusso implementato è:

```text
Client
  |
  | POST /api/products
  v
ProductController
  |
  v
ProductService --------------------> PostgreSQL
  |                                   salva Product
  | commit della transazione
  v
Spring application event
  |
  v
ProductEventKafkaPublisher
  |
  | KafkaTemplate.send(topic, key, event)
  v
Kafka broker
  |
  | topic: spring-course.product-events
  v
ProductEventKafkaConsumer
  |
  v
log applicativo con evento, key, partition e offset
```

La risposta REST continua a restituire `ProductResponse`: Kafka è un canale aggiuntivo di comunicazione tra componenti, non sostituisce l'API.

## 3. Concetti fondamentali di Kafka

### Broker

Il broker è il server Kafka che riceve, conserva e rende disponibili i messaggi ai consumer. Nel laboratorio utilizziamo un solo broker in Docker.

### Topic

Un topic è un flusso nominato di record. Nel progetto abbiamo un topic dedicato agli eventi dei prodotti:

```text
spring-course.product-events
```

Il topic non è una coda tradizionale: i record restano conservati secondo le politiche di retention e possono essere letti da gruppi consumer diversi.

### Partition

Un topic è suddiviso in una o più partizioni. Le partizioni consentono di distribuire i record e il lavoro tra più consumer. L'ordine è garantito all'interno di una singola partizione, non globalmente tra tutte le partizioni.

Nel progetto il topic viene creato con tre partizioni. La configurazione è in:

`src/main/java/com/example/spring_course/kafka/config/KafkaTopicConfig.java`

### Key

Ogni record può avere una key. Kafka usa la key per determinare la partizione di destinazione. Nel progetto usiamo l'ID del prodotto:

```java
String key = event.productId().toString();
kafkaTemplate.send(topicName, key, event);
```

Così gli eventi relativi allo stesso prodotto vengono indirizzati alla stessa partizione e conservano il loro ordine relativo. Questo è importante, ad esempio, per evitare che l'evento `UPDATED` di un prodotto venga letto prima del suo evento `CREATED`.

### Offset

Ogni record ha un offset nella propria partizione. L'offset identifica la posizione del record e consente al consumer group di ricordare da dove riprendere la lettura.

### Producer, consumer e consumer group

- Il producer pubblica record su un topic.
- Il consumer legge i record da un topic.
- Un consumer group è l'insieme dei consumer che collaborano per leggere un topic. All'interno dello stesso gruppo, una partizione viene assegnata a un solo consumer alla volta.
- Consumer appartenenti a gruppi diversi possono leggere indipendentemente gli stessi record.

Nel progetto il gruppo è `spring-course-product-events`. La concurrency è impostata a tre, coerentemente con le tre partizioni del topic. Con un solo processo applicativo, il listener può quindi utilizzare fino a tre consumer concorrenti; con un numero minore di partizioni non si ottiene parallelismo aggiuntivo oltre il numero di partizioni.

## 4. Kafka e Docker Compose

Nel file `docker-compose.yml` è stato aggiunto il servizio `kafka` che utilizza l'immagine ufficiale Apache `apache/kafka:4.4.0` in modalità KRaft (senza ZooKeeper).

Per questo laboratorio non montiamo un volume Docker sulla directory dei log KRaft: l'immagine avvia Kafka con l'utente non privilegiato `appuser` (UID 1000) e un volume appena creato può risultare non scrivibile da tale utente. Lasciamo quindi usare all'immagine la propria directory predefinita. È una scelta semplice per lo sviluppo didattico locale; se si vuole conservare lo stato del broker anche dopo la ricreazione del container, occorre configurare un volume persistente con proprietario e permessi coerenti con UID/GID 1000.

Avvio del solo broker:

```powershell
docker compose up -d kafka
```

Oppure avvio di tutte le infrastrutture già previste dal progetto:

```powershell
docker compose up -d postgres-db mongo kafka
```

Verifica dello stato:

```powershell
docker compose ps
```

Il broker espone la porta `9092` sul computer. Per l'applicazione avviata da IntelliJ o da Maven l'indirizzo è quindi `localhost:9092`.

Per visualizzare i log del broker:

```powershell
docker logs -f spring-course-kafka
```

> Questa configurazione è per sviluppo locale: un solo broker, una replica e nessuna autenticazione. Non è una configurazione adatta alla produzione.

## 5. Dipendenza Maven

In `pom.xml` è stata aggiunta la dipendenza gestita dal BOM Spring Boot:

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-kafka</artifactId>
</dependency>
```

Lo starter integra Spring for Apache Kafka e consente a Spring Boot di configurare automaticamente le componenti infrastrutturali in base alle proprietà `spring.kafka.*`.

Non abbiamo definito manualmente `ProducerFactory`, `ConsumerFactory` e `KafkaTemplate`: per questa esercitazione utilizziamo l'autoconfigurazione di Spring Boot.

## 6. Configurazione applicativa

Le proprietà sono in `src/main/resources/application.properties`:

```properties
app.kafka.enabled=${APP_KAFKA_ENABLED:false}
app.kafka.topic.product-events=spring-course.product-events

spring.kafka.bootstrap-servers=${KAFKA_BOOTSTRAP_SERVERS:localhost:9092}

spring.kafka.producer.key-serializer=org.apache.kafka.common.serialization.StringSerializer
spring.kafka.producer.value-serializer=org.springframework.kafka.support.serializer.JacksonJsonSerializer
spring.kafka.producer.acks=all
spring.kafka.producer.properties[spring.json.add.type.headers]=false

spring.kafka.consumer.group-id=spring-course-product-events
spring.kafka.consumer.auto-offset-reset=earliest
spring.kafka.consumer.key-deserializer=org.apache.kafka.common.serialization.StringDeserializer
spring.kafka.consumer.value-deserializer=org.springframework.kafka.support.serializer.JacksonJsonDeserializer
spring.kafka.consumer.properties[spring.json.value.default.type]=com.example.spring_course.kafka.model.ProductEvent
spring.kafka.consumer.properties[spring.json.trusted.packages]=com.example.spring_course.kafka.model

spring.kafka.listener.concurrency=3
```

Le proprietà più importanti:

| Proprietà | Significato |
|---|---|
| `bootstrap-servers` | Indirizzo del broker Kafka |
| `key-serializer` | Trasforma la key Java in byte |
| `value-serializer` | Trasforma l'evento Java in JSON |
| `group-id` | Identifica il consumer group |
| `auto-offset-reset=earliest` | Per un nuovo gruppo, in assenza di offset salvati, legge dal record più vecchio disponibile |
| `key-deserializer` | Ricostruisce la key dal record |
| `value-deserializer` | Ricostruisce l'oggetto `ProductEvent` dal JSON |
| `listener.concurrency` | Numero massimo di consumer concorrenti per il listener |

Il flag `app.kafka.enabled` vale `false` per impostazione predefinita. Serve a mantenere indipendenti gli altri laboratori e i test automatici: se Kafka non è avviato, il normale CRUD continua a funzionare senza tentare connessioni al broker.

Per attivare Kafka quando si avvia l'applicazione, configurare le variabili d'ambiente:

```text
APP_KAFKA_ENABLED=true
KAFKA_BOOTSTRAP_SERVERS=localhost:9092
```

La configurazione IntelliJ `RUN TEST` inclusa nel progetto imposta già queste due variabili. Se si crea una nuova Run Configuration, aggiungerle nella sezione Environment variables (oltre alle altre variabili richieste, tra cui `JWT_SECRET`). Per i test JUnit il file `src/test/resources/application-test.properties` mantiene Kafka disabilitato.

## 7. Il messaggio: `ProductEvent`

Il progetto non invia direttamente l'entità JPA `Product`. È preferibile pubblicare un DTO indipendente dal modello di persistenza, per non esporre campi interni o proxy Hibernate.

File:

- `src/main/java/com/example/spring_course/kafka/model/ProductEvent.java`
- `src/main/java/com/example/spring_course/kafka/model/ProductEventType.java`

Il record è:

```java
public record ProductEvent(
        UUID eventId,
        ProductEventType eventType,
        Instant occurredAt,
        Long productId,
        String name,
        String category,
        BigDecimal price
) {}
```

Gli eventi possibili sono:

- `CREATED`: il prodotto è stato creato;
- `UPDATED`: il prodotto è stato modificato;
- `DELETED`: il prodotto è stato eliminato.

Esempio di JSON inviato a Kafka:

```json
{
  "eventId": "d1f6b8bf-62a9-42e1-9c4a-9e4b7f4a8f9c",
  "eventType": "CREATED",
  "occurredAt": "2026-11-30T09:00:00Z",
  "productId": 12,
  "name": "Samsung OLED",
  "category": "TV",
  "price": 1499.99
}
```

I valori di `eventId` e `occurredAt` sono generati dal servizio al momento dell'operazione; i valori mostrati sono solo un esempio illustrativo.

## 8. Dove nasce l'evento: `ProductService`

File:

`src/main/java/com/example/spring_course/service/ProductService.java`

Il servizio riceve `ApplicationEventPublisher` tramite dependency injection. Dopo aver salvato il prodotto crea e pubblica un `ProductEvent` come evento interno di Spring:

```java
Product savedProduct = productRepository.save(product);
publishProductEvent(ProductEventType.CREATED, savedProduct);
```

La stessa logica viene usata nell'aggiornamento e nell'eliminazione. Nel caso della cancellazione il servizio recupera prima il prodotto, così può costruire l'evento `DELETED` con i dati essenziali del prodotto eliminato.

Il metodo `publishProductEvent` costruisce un DTO immutabile:

```java
private void publishProductEvent(ProductEventType eventType, Product product) {
    ProductEvent event = new ProductEvent(
            UUID.randomUUID(),
            eventType,
            Instant.now(),
            product.getId(),
            product.getName(),
            product.getCategory(),
            product.getPrice()
    );
    eventPublisher.publishEvent(event);
}
```

Attenzione: `ApplicationEventPublisher` non è Kafka. È il meccanismo interno di Spring con cui il servizio comunica che è avvenuto un fatto applicativo. Un componente separato ascolta questo evento e lo inoltra al broker.

## 9. Quando pubblichiamo su Kafka: `ProductEventKafkaPublisher`

File:

`src/main/java/com/example/spring_course/kafka/producer/ProductEventKafkaPublisher.java`

Il metodo è annotato con:

```java
@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
```

Questo significa che il listener viene eseguito dopo il commit della transazione che ha prodotto l'evento. Se la transazione PostgreSQL viene annullata, l'evento non viene inoltrato a Kafka.

Il publisher usa `KafkaTemplate`:

```java
kafkaTemplate.send(topicName, key, event)
        .whenComplete((result, exception) -> {
            // log del risultato o dell'errore di invio
        });
```

`KafkaTemplate` è il componente Spring usato per inviare record al broker. Il metodo `send` restituisce un `CompletableFuture`: l'applicazione non blocca il thread HTTP aspettando la conferma di Kafka. Il callback scrive nei log topic, partition e offset, oppure l'errore di invio.

### Perché usare `AFTER_COMMIT`?

Se pubblicassimo il messaggio prima del commit PostgreSQL, un consumer potrebbe ricevere l'evento anche se la transazione database venisse poi annullata. Pubblicando dopo il commit evitiamo questa specifica incongruenza.

### Limite importante: non è ancora un Outbox Pattern

La pubblicazione dopo il commit non rende atomiche le due operazioni. Può accadere che PostgreSQL confermi il commit e che, subito dopo, Kafka non sia disponibile: il dato è salvato ma l'evento non viene consegnato. Questa implementazione è intenzionalmente didattica e non garantisce consegna affidabile in ogni scenario di guasto.

In un sistema che non può perdere eventi si può introdurre il **Transactional Outbox Pattern**: nella stessa transazione PostgreSQL si salva il prodotto e una riga outbox; un publisher separato legge le righe non ancora inviate e le pubblica su Kafka, marcandole come inviate. Il consumer deve inoltre essere idempotente perché in presenza di retry può ricevere nuovamente lo stesso evento.

## 10. Come viene ricevuto: `ProductEventKafkaConsumer`

File:

`src/main/java/com/example/spring_course/kafka/consumer/ProductEventKafkaConsumer.java`

Il consumer usa `@KafkaListener`:

```java
@KafkaListener(topics = "${app.kafka.topic.product-events}")
public void consume(ConsumerRecord<String, ProductEvent> record) {
    ProductEvent event = record.value();
    // log dell'evento
}
```

Spring crea e gestisce il listener container. Quando arriva un record, il metodo riceve un `ConsumerRecord` contenente:

- `key()`: l'ID del prodotto usato come chiave;
- `value()`: il DTO `ProductEvent` deserializzato;
- `topic()`: il nome del topic;
- `partition()`: la partizione;
- `offset()`: la posizione del record nella partizione.

In questa prima esercitazione il consumer scrive i dati nei log e non modifica il database. In questo modo è possibile osservare l'intero ciclo senza introdurre effetti collaterali o duplicare il CRUD.

## 11. Avvio e prova end-to-end

### Passo 1 - Avviare le infrastrutture

```powershell
docker compose up -d postgres-db mongo kafka
docker compose ps
```

Attendere che PostgreSQL e Kafka risultino disponibili/healthy.

### Passo 2 - Attivare Kafka nell'applicazione

Impostare nella Run Configuration di IntelliJ:

```text
APP_KAFKA_ENABLED=true
KAFKA_BOOTSTRAP_SERVERS=localhost:9092
```

Avviare l'app con il profilo `test`, come per le lezioni precedenti. Il progetto richiede anche il `JWT_SECRET` già presente nella configurazione `config-env/test.env`.

Quando `app.kafka.enabled=true`, Spring crea il topic `spring-course.product-events` se non esiste e attiva publisher e consumer.

### Passo 3 - Ottenere il JWT

Il CRUD è protetto da Spring Security. Usare la richiesta Bruno `LOGIN` già presente nella collection:

```http
POST /api/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123"
}
```

La collection Bruno salva automaticamente `accessToken` nell'ambiente come `access_token`.

### Passo 4 - Creare un prodotto

Usare la richiesta Bruno `PRODUCTS/CREATE` oppure inviare:

```http
POST /api/products
Authorization: Bearer <JWT>
Content-Type: application/json

{
  "name": "Samsung OLED",
  "description": "Televisione",
  "price": 1499.99,
  "category": "TV",
  "brand": "Samsung"
}
```

La risposta HTTP è il `ProductResponse` con l'ID assegnato dal database. Dopo il commit, il publisher invia un evento `CREATED` al topic.

### Passo 5 - Modificare ed eliminare

Ripetere l'operazione con:

- `PUT /api/products/{id}` per verificare l'evento `UPDATED`;
- `DELETE /api/products/{id}` per verificare l'evento `DELETED`.

Le richieste devono includere il bearer token.

### Passo 6 - Osservare i log dell'applicazione

Nei log dell'applicazione cercare le righe:

```text
Kafka event published: topic=..., partition=..., offset=..., key=..., type=...
Kafka event received: topic=..., partition=..., offset=..., key=..., eventId=..., type=...
```

Il primo log proviene dal producer, il secondo dal consumer. Il valore di partition e offset permette di collegare la pubblicazione alla lettura.

### Passo 7 - Ispezionare topic e messaggi da terminale

Elenco topic:

```powershell
docker exec -it spring-course-kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --list
```

Dettagli del topic:

```powershell
docker exec -it spring-course-kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --describe --topic spring-course.product-events
```

Lettura dei messaggi dall'inizio:

```powershell
docker exec -it spring-course-kafka /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic spring-course.product-events --from-beginning --property print.key=true --property key.separator=" | "
```

Il consumer da terminale è un consumer separato dal consumer group dell'applicazione e permette di ispezionare i messaggi già conservati nel topic.

## 12. Cosa succede se riavvio il consumer?

Kafka conserva i record secondo la retention configurata sul broker. Il consumer group mantiene gli offset già confermati. Quando il consumer riparte con lo stesso `group-id`, riprende dalla posizione memorizzata. Se si crea un gruppo nuovo, `auto-offset-reset=earliest` gli permette di iniziare dal record più vecchio ancora disponibile.

`earliest` non significa che il consumer rilegga sempre tutti i messaggi a ogni avvio: si applica quando il gruppo non ha un offset valido memorizzato.

## 13. Error handling, retry e Dead Letter Topic

La versione presente nel repository è volutamente minimale: il listener dimostrativo non implementa una politica applicativa di retry, né configura un Dead Letter Topic.

In un'applicazione reale occorre definire:

- quali errori sono temporanei e quindi ripetibili;
- quanti tentativi effettuare e con quale intervallo;
- cosa fare quando i tentativi terminano;
- come isolare i messaggi non elaborabili in un Dead Letter Topic (DLT);
- come evitare effetti duplicati se lo stesso evento viene consegnato più di una volta.

Non bisogna confondere la key Kafka con una chiave di idempotenza: la key determina la partizione, mentre l'idempotenza richiede una logica applicativa (ad esempio registrare gli `eventId` già elaborati o usare un vincolo univoco).

## 14. Garanzie di consegna e cosa non promette questa demo

Kafka supporta differenti configurazioni di producer e consumer. In questa esercitazione:

- `acks=all` chiede al broker una conferma dopo la replica prevista dal topic; tuttavia il topic locale ha una sola replica;
- il consumer group registra gli offset secondo il comportamento del listener container;
- non abbiamo implementato una transazione distribuita tra PostgreSQL e Kafka;
- non abbiamo implementato un Outbox, un DLT o una deduplicazione applicativa.

Quindi non descrivere questa demo come "exactly once" o come consegna garantita end-to-end. È un laboratorio per capire il ciclo producer-topic-consumer e la separazione tra la transazione database e il messaggio.

## 15. Differenza tra REST, `@Async` e Kafka

Nel repository sono presenti tre meccanismi che gli studenti possono confrontare:

| Meccanismo | Esempio del progetto | A cosa serve |
|---|---|---|
| REST | `ProductController` | Richiesta/risposta tra client e API |
| `@Async` | `ProductAsyncService` | Eseguire un metodo su un thread separato nella stessa applicazione |
| Kafka | `ProductEventKafkaPublisher` e `ProductEventKafkaConsumer` | Scambiare messaggi tramite un broker, anche tra applicazioni indipendenti |

`@Async` non è un message broker: se il processo termina, il task in memoria può andare perso. Kafka conserva i record sul broker secondo la propria configurazione e consente a consumer indipendenti di leggerli.

## 16. Esercitazione per gli studenti

1. Avviare PostgreSQL e Kafka con Docker Compose.
2. Attivare `APP_KAFKA_ENABLED=true` e avviare l'applicazione.
3. Effettuare login da Bruno e creare due prodotti.
4. Verificare che ogni prodotto generi un evento `CREATED`.
5. Modificare il primo prodotto e verificare l'evento `UPDATED`.
6. Eliminare il secondo prodotto e verificare l'evento `DELETED`.
7. Confrontare le key dei tre eventi e osservare partition e offset.
8. Creare un secondo consumer group da terminale e verificare che possa leggere gli stessi record indipendentemente dal gruppo dell'applicazione.

### Domande di verifica

1. Perché abbiamo scelto `productId` come key?
2. Cosa succede se il topic ha tre partizioni ma il consumer group ha un solo consumer?
3. Due consumer nello stesso gruppo leggono entrambi ogni messaggio?
4. Due consumer appartenenti a gruppi diversi possono leggere gli stessi record?
5. Qual è la differenza tra un evento Spring pubblicato con `ApplicationEventPublisher` e un record pubblicato con `KafkaTemplate`?
6. Perché il publisher usa `TransactionPhase.AFTER_COMMIT`?
7. Perché `AFTER_COMMIT` non risolve il problema del commit PostgreSQL riuscito e invio Kafka fallito?
8. A cosa servono retry, DLT, idempotenza e Outbox Pattern?

## 17. Riepilogo dei file modificati/aggiunti

| File | Responsabilità |
|---|---|
| `pom.xml` | Dipendenza `spring-boot-starter-kafka` |
| `docker-compose.yml` | Broker Kafka locale in KRaft |
| `src/main/resources/application.properties` | Bootstrap server, JSON serializer/deserializer, consumer group e topic |
| `src/main/java/com/example/spring_course/service/ProductService.java` | Genera gli eventi `CREATED`, `UPDATED`, `DELETED` |
| `kafka/model/ProductEvent.java` | Contratto JSON dell'evento |
| `kafka/model/ProductEventType.java` | Tipi di evento disponibili |
| `kafka/config/KafkaTopicConfig.java` | Creazione automatica del topic a tre partizioni |
| `kafka/producer/ProductEventKafkaPublisher.java` | Invio post-commit con `KafkaTemplate` |
| `kafka/consumer/ProductEventKafkaConsumer.java` | Lettura con `@KafkaListener` |
| `src/test/resources/application-test.properties` | Kafka disabilitato nei test automatici |
| `config-env/test.env` | Abilitazione Kafka per la Run Configuration locale, se il file env è caricato da IntelliJ |

## 18. Riferimenti ufficiali

- [Apache Kafka - Docker](https://kafka.apache.org/44/getting-started/docker/)
- [Spring Boot - Apache Kafka support](https://docs.spring.io/spring-boot/reference/messaging/kafka.html)
- [Spring for Apache Kafka - Quick Tour](https://docs.spring.io/spring-kafka/reference/4.1/quick-tour.html)
- [Spring for Apache Kafka - Serialization and Deserialization](https://docs.spring.io/spring-kafka/reference/kafka/serdes.html)
