# Lezione: Apache Camel con Spring Boot

**Progetto:** Spring Course  
**Stack:** Java 25 · Spring Boot 4.1.1 · Apache Camel 4.23.0 · Apache Kafka 4.4.0 · PostgreSQL 16  
**Durata indicativa:** 2 ore e 30 minuti  
**Prerequisiti:** REST e Spring Boot, dependency injection, JSON, concetti base di Kafka (topic, messaggi e consumer group).

Questa lezione introduce Apache Camel e lo integra nel progetto Spring Course. Non crea un'applicazione separata: usa gli eventi `ProductEvent` già pubblicati dal servizio prodotti su Kafka e li instrada verso cartelle di audit differenti in base al tipo di evento.

---

## 1. Obiettivi della lezione

Al termine della lezione lo studente dovrebbe saper:

1. spiegare a cosa serve un framework di integrazione;
2. distinguere `CamelContext`, route, endpoint, `Exchange`, message, header e processor;
3. leggere e scrivere una route con `RouteBuilder`;
4. riconoscere e applicare alcuni Enterprise Integration Patterns (EIP);
5. integrare Apache Camel in un'applicazione Spring Boot;
6. consumare messaggi Kafka con un consumer group dedicato;
7. trasformare e instradare un evento verso destinazioni diverse;
8. introdurre una semplice gestione degli errori e dei retry.

### Scaletta suggerita

| Tempo | Argomento |
|---:|---|
| 20 min | Perché esistono i framework di integrazione e cos'è Camel |
| 25 min | CamelContext, Route, Endpoint, Exchange, Message e Processor |
| 25 min | EIP: Content-Based Router, Filter, Split, Multicast e Pipeline |
| 20 min | Integrazione Camel + Spring Boot |
| 35 min | Lettura guidata della route presente nel repository |
| 15 min | Avvio Docker, test con Bruno e lettura dei file prodotti |
| 10 min | Error handling, limiti dell'esempio e domande |

## 2. Il problema che Apache Camel risolve

In un sistema applicativo reale i dati devono spesso transitare tra tecnologie differenti:

- un servizio espone API REST;
- un broker Kafka distribuisce eventi;
- un database conserva lo stato applicativo;
- un server FTP o una cartella condivisa riceve file;
- un sistema esterno espone un endpoint HTTP o SOAP.

Senza un framework di integrazione, ogni collegamento richiede codice specifico: client, conversioni, controlli, retry, gestione delle eccezioni e logica di instradamento. Quando i collegamenti aumentano, il codice d'integrazione rischia di diventare duplicato e difficile da manutenere.

**Apache Camel** è un framework di integrazione che offre componenti per collegare sistemi diversi e un DSL per descrivere come i messaggi devono essere ricevuti, trasformati, filtrati e inviati.

Camel non è un message broker e non sostituisce Kafka. Kafka conserva e distribuisce i record; Camel collega endpoint e orchestra il percorso dei messaggi.

### Quando può essere utile

- collegare sistemi che usano protocolli diversi;
- spostare dati da Kafka a file, database o API;
- trasformare un payload da un formato a un altro;
- applicare regole di routing;
- coordinare più passaggi di una pipeline d'integrazione.

## 3. Architettura generale di Camel

![Infografica Apache Camel](images/Apache_Camel_Infografica.png)

### I concetti fondamentali

| Concetto | Significato | Esempio |
|---|---|---|
| `CamelContext` | Runtime che gestisce componenti, endpoint e route | Il contesto avviato dall'autoconfigurazione Spring Boot |
| `Route` | Flusso di elaborazione composto da una sorgente e da una serie di step | Kafka → deserializzazione → routing → file |
| `Endpoint` | Punto di ingresso o uscita identificato da uno schema URI | `kafka:topic`, `file:directory`, `log:category`, `direct:name` |
| `Exchange` | Contenitore che viaggia attraverso la route | Una singola elaborazione di un evento prodotto |
| `Message` | Messaggio contenuto nell'Exchange | Body e headers |
| `Body` | Contenuto principale del messaggio | JSON oppure oggetto `ProductEvent` |
| `Headers` | Metadati associati al messaggio | `productId`, `eventType`, `CamelFileName` |
| `Processor` | Codice Java personalizzato eseguito nella route | Estrazione di ID e tipo evento |
| `Component` | Implementazione del protocollo o della tecnologia | Kafka, File, HTTP, JDBC, FTP |

Un `Exchange` contiene normalmente il messaggio in ingresso, proprietà dell'elaborazione e, quando applicabile, il messaggio di uscita. Nelle route moderne si lavora soprattutto con `exchange.getMessage()`.

### Route, `from` e `to`

Una route stabilisce da dove arriva un messaggio e dove deve essere inviato:

```java
from("file:input")
    .to("log:received");
```

- `from(...)` definisce l'endpoint consumer, cioè la sorgente;
- `to(...)` definisce un endpoint producer, cioè una destinazione;
- gli step intermedi realizzano trasformazioni o controlli.

Gli endpoint usano una sintassi URI generalmente composta da:

```text
component:resource?option1=value1&option2=value2
```

Esempi:

```text
kafka:spring-course.product-events?brokers=localhost:9092
file:data/camel/audit/created
log:product-events
 direct:next-step
```

`direct:` è un endpoint interno alla stessa applicazione Camel e permette di dividere una route in più route collegate.

## 4. Enterprise Integration Patterns (EIP)

Gli EIP sono pattern ricorrenti per risolvere problemi d'integrazione. Camel ne mette a disposizione molte implementazioni tramite DSL.

### 4.1 Content-Based Router (`choice`)

Invia il messaggio a una destinazione diversa in base al suo contenuto o ai suoi metadati.

```java
from("direct:product-event")
    .choice()
        .when(header("eventType").isEqualTo("CREATED"))
            .to("direct:created")
        .when(header("eventType").isEqualTo("UPDATED"))
            .to("direct:updated")
        .otherwise()
            .to("direct:other");
```

Nel progetto viene usato per separare gli eventi `CREATED`, `UPDATED` e `DELETED`.

### 4.2 Filter

Permette di proseguire solo se una condizione è soddisfatta:

```java
from("direct:products")
    .filter(simple("${body.price} > 100"))
        .to("direct:expensive-products");
```

### 4.3 Transform

Modifica il contenuto del messaggio, per esempio convertendo un oggetto in JSON:

```java
from("direct:serialize")
    .marshal().json(JsonLibrary.Jackson);
```

### 4.4 Splitter

Divide un messaggio che contiene una collezione in più messaggi indipendenti:

```java
from("direct:split-products")
    .split(body())
        .to("log:single-product");
```

### 4.5 Multicast

Invia lo stesso messaggio a più destinazioni:

```java
from("direct:notify")
    .multicast()
        .to("direct:email", "direct:audit", "direct:metrics");
```

### 4.6 Pipeline

Descrive una sequenza di elaborazioni in cui l'output di uno step diventa l'input del successivo:

```java
from("direct:order")
    .to("bean:validateOrder")
    .to("bean:calculateTotals")
    .to("bean:saveOrder");
```

### 4.7 Error Handler e Dead Letter

Camel può configurare redelivery, ritardi e una destinazione per gli scarti. Una Dead Letter Queue può essere un endpoint Kafka/JMS o, per un laboratorio locale, una cartella/file.

È importante distinguere il **Dead Letter Channel di Camel** da un **Kafka Dead Letter Topic**: sono due meccanismi diversi, anche se possono essere combinati.

## 5. Camel con Spring Boot

Apache Camel offre starter Spring Boot. Quando il contesto Spring individua un bean `RouteBuilder`, Camel lo registra e avvia le route in base alla propria configurazione.

Nel progetto usiamo:

- `camel-spring-boot-starter`: autoconfigurazione Camel;
- `camel-kafka-starter`: endpoint Kafka;
- `camel-jackson3-starter`: serializzazione/deserializzazione JSON con Jackson 3;
- `camel-file-starter`: scrittura dei file di audit.

### Versioni

Il repository utilizza Spring Boot `4.1.1` e Java `25`. La lezione usa Apache Camel `4.23.0`, che supporta Java 25. Camel Spring Boot dalla linea 4.19 supporta Spring Boot 4; la linea 4.21 è stata allineata a Spring Boot 4.1.

Il progetto usa Jackson 3, coerentemente con lo stack Spring Boot 4. Per questa ragione usa `camel-jackson3-starter`, non `camel-jackson-starter`. Non vanno aggiunti entrambi i moduli Jackson Camel nella stessa applicazione.

### Dipendenze Maven aggiunte

In `pom.xml` è definita la versione Camel in una property e viene importato il BOM per mantenere allineate le versioni dei moduli:

```xml
<properties>
    <camel.version>4.23.0</camel.version>
</properties>

<dependencyManagement>
    <dependencies>
        <dependency>
            <groupId>org.apache.camel.springboot</groupId>
            <artifactId>camel-spring-boot-bom</artifactId>
            <version>${camel.version}</version>
            <type>pom</type>
            <scope>import</scope>
        </dependency>
    </dependencies>
</dependencyManagement>
```

Starter utilizzati:

```xml
<dependency>
    <groupId>org.apache.camel.springboot</groupId>
    <artifactId>camel-spring-boot-starter</artifactId>
</dependency>
<dependency>
    <groupId>org.apache.camel.springboot</groupId>
    <artifactId>camel-kafka-starter</artifactId>
</dependency>
<dependency>
    <groupId>org.apache.camel.springboot</groupId>
    <artifactId>camel-jackson3-starter</artifactId>
</dependency>
<dependency>
    <groupId>org.apache.camel.springboot</groupId>
    <artifactId>camel-file-starter</artifactId>
</dependency>
```

Dopo aver aggiunto le dipendenze, ricaricare il progetto Maven da IntelliJ oppure eseguire:

```powershell
mvn clean install -DskipTests
```

Il progetto richiede Java 25, coerentemente con la property `java.version` già presente nel POM.

## 6. Il caso pratico nel progetto Spring Course

Il progetto ha già un flusso di eventi prodotto basato su Spring Kafka:

1. il client invia una richiesta REST a `ProductController`;
2. `ProductService` salva/aggiorna/elimina il prodotto su PostgreSQL;
3. il servizio crea un `ProductEvent`;
4. `ApplicationEventPublisher` pubblica un evento applicativo Spring;
5. `ProductEventKafkaPublisher` invia l'evento su Kafka dopo il commit;
6. `ProductEventKafkaConsumer` riceve il messaggio usando il suo consumer group.

La lezione Camel aggiunge un secondo consumer indipendente sullo stesso topic. Camel usa un group ID diverso e quindi riceve una propria copia dei record, senza sottrarli al consumer Spring Kafka.

### Flusso aggiunto

```text
ProductService
     |
     | ProductEvent (CREATED / UPDATED / DELETED)
     v
ApplicationEventPublisher
     |
     | AFTER_COMMIT
     v
ProductEventKafkaPublisher
     |
     v
Kafka topic: spring-course.product-events
     |
     +------------------------------+
     |                              |
     v                              v
Spring Kafka consumer         Apache Camel route
 group: spring-course-        group: spring-course-
 product-events              camel-product-events
     |                              |
     v                              v
Log applicativo               Unmarshal JSON → ProductEvent
                                    |
                                    v
                              Content-Based Router
                                    |
                 +------------------+------------------+
                 |                  |                  |
                 v                  v                  v
              CREATED            UPDATED            DELETED
                 |                  |                  |
                 v                  v                  v
             audit/created      audit/updated       audit/deleted
```

### Perché due consumer group?

Il consumer group Spring e il consumer group Camel sono distinti:

- `spring-course-product-events` è quello del listener Spring Kafka già presente;
- `spring-course-camel-product-events` è quello della route Camel.

Consumer appartenenti a gruppi diversi possono leggere indipendentemente gli stessi record e mantenere offset distinti. Se avessimo usato lo stesso group ID, i consumer avrebbero invece condiviso il lavoro e ogni record sarebbe stato assegnato a un solo consumer del gruppo.

## 7. Configurazione applicativa

In `src/main/resources/application.properties` sono state aggiunte queste proprietà:

```properties
app.camel.enabled=${APP_CAMEL_ENABLED:false}
app.camel.kafka.group-id=${APP_CAMEL_KAFKA_GROUP_ID:spring-course-camel-product-events}
app.camel.audit-directory=${APP_CAMEL_AUDIT_DIRECTORY:data/camel/audit}

# Riutilizza il mapper Jackson 3 configurato da Spring Boot, se disponibile.
camel.dataformat.jackson.auto-discover-object-mapper=true
```

`app.camel.enabled` è `false` per default: gli altri laboratori e i test non devono avviare automaticamente il consumer Camel. La route è annotata con `@ConditionalOnProperty` e viene registrata solo quando `APP_CAMEL_ENABLED=true`.

Il repository mantiene anche `app.kafka.enabled`. Perché il flusso completo funzioni, entrambi i flag devono essere abilitati:

- `APP_KAFKA_ENABLED=true`: abilita il publisher Kafka e il consumer Spring già esistenti;
- `APP_CAMEL_ENABLED=true`: abilita la route Camel.

## 8. La route implementata

File:

`src/main/java/com/example/spring_course/camel/route/ProductEventCamelRoute.java`

La classe estende `RouteBuilder` e viene scoperta automaticamente da Spring Boot. La route consuma il topic esistente e usa un proprio group ID.

### 8.1 Consumo Kafka

```java
from("kafka:{{app.kafka.topic.product-events}}"
        + "?brokers={{spring.kafka.bootstrap-servers}}"
        + "&groupId={{app.camel.kafka.group-id}}"
        + "&autoOffsetReset=earliest"
        + "&keyDeserializer=org.apache.kafka.common.serialization.StringDeserializer"
        + "&valueDeserializer=org.apache.kafka.common.serialization.StringDeserializer"
        + "&consumersCount=1")
```

Le opzioni principali:

| Opzione | Funzione |
|---|---|
| `brokers` | Indirizzo del broker Kafka |
| `groupId` | Consumer group indipendente della route Camel |
| `autoOffsetReset=earliest` | Per un gruppo senza offset valido, parte dal record più vecchio disponibile |
| `keyDeserializer` | Legge la key come stringa |
| `valueDeserializer` | Legge il payload JSON come stringa |
| `consumersCount=1` | Avvia un consumer Camel per questa route |

Il consumer Camel usa `StringDeserializer` per il value perché il messaggio viene poi convertito da JSON a `ProductEvent` attraverso il data format Jackson 3.

### 8.2 Deserializzazione JSON

```java
.unmarshal().json(JsonLibrary.Jackson, ProductEvent.class)
```

Dopo questo step il body, inizialmente una stringa JSON, diventa un oggetto Java `ProductEvent`.

### 8.3 Preparazione degli header

```java
.process(exchange -> {
    ProductEvent event = exchange.getMessage().getBody(ProductEvent.class);
    exchange.getMessage().setHeader("camelEventType", event.eventType().name());
    exchange.getMessage().setHeader("productId", event.productId());
    exchange.getMessage().setHeader("eventId", event.eventId());
    exchange.getMessage().setHeader(
            Exchange.FILE_NAME,
            event.productId() + "-" + event.eventId() + ".json");
})
```

Il `Processor` esegue codice Java personalizzato e aggiunge metadati all'Exchange. `Exchange.FILE_NAME` è l'header che il componente File usa come nome del file da creare.

### 8.4 Content-Based Router

```java
.choice()
    .when(header("camelEventType").isEqualTo("CREATED"))
        .marshal().json(JsonLibrary.Jackson)
        .to("file:{{app.camel.audit-directory}}/created?fileExist=Override")
    .when(header("camelEventType").isEqualTo("UPDATED"))
        .marshal().json(JsonLibrary.Jackson)
        .to("file:{{app.camel.audit-directory}}/updated?fileExist=Override")
    .when(header("camelEventType").isEqualTo("DELETED"))
        .marshal().json(JsonLibrary.Jackson)
        .to("file:{{app.camel.audit-directory}}/deleted?fileExist=Override")
    .otherwise()
        .marshal().json(JsonLibrary.Jackson)
        .to("file:{{app.camel.audit-directory}}/unknown?fileExist=Override")
.end();
```

Il messaggio è instradato in base all'evento. Prima della scrittura viene convertito nuovamente in JSON. Ogni evento produce un file distinto, denominato con product ID ed event ID.

## 9. Gestione degli errori nella demo

La route configura una politica didattica di redelivery:

- massimo 2 tentativi aggiuntivi;
- ritardo iniziale di 1 secondo;
- backoff esponenziale;
- se il messaggio continua a fallire, viene inviato alla cartella `data/camel/audit/errors` in un file `camel-errors.log`.

Configurazione presente nella classe:

```java
errorHandler(deadLetterChannel(
        "file:{{app.camel.audit-directory}}/errors?fileName=camel-errors.log&fileExist=Append")
        .useOriginalMessage()
        .maximumRedeliveries(2)
        .redeliveryDelay(1_000)
        .useExponentialBackOff()
        .backOffMultiplier(2));
```

`useOriginalMessage()` chiede a Camel di inviare al canale di errore il messaggio originale ricevuto dalla route, anziché un body che potrebbe essere stato trasformato negli step intermedi.

Questa è una **destinazione di errore su file locale**, utile per comprendere il Dead Letter Channel. Non è un Kafka DLT e non costituisce una strategia completa di affidabilità per la produzione. In produzione andrebbero definite classi di errore specifiche, retry selettivi, backoff, deduplicazione, retention e un DLT monitorato.

## 10. Avvio dell'ambiente

### Prerequisiti

- Docker Desktop avviato;
- Java 25 configurato in IntelliJ;
- Maven configurato;
- progetto compilabile con le dipendenze disponibili;
- Kafka avviato sulla porta locale `9092`.

Avvia Kafka e PostgreSQL:

```powershell
docker compose up -d kafka postgres-db
```

Per verificare lo stato:

```powershell
docker compose ps
```

Per visualizzare i log di Kafka:

```powershell
docker logs -f spring-course-kafka
```

Il topic viene creato dalla configurazione `KafkaTopicConfig` quando `APP_KAFKA_ENABLED=true`.

### Git Bash su Windows

Se Git Bash converte i percorsi Linux usati da `docker exec` in percorsi Windows, anteporre `MSYS_NO_PATHCONV=1`:

```bash
MSYS_NO_PATHCONV=1 docker exec -it spring-course-kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --list
```

Da PowerShell il comando può essere eseguito senza prefisso.

## 11. Avvio dell'applicazione da IntelliJ

Nel repository è stata aggiunta la Run Configuration:

`RUN CAMEL`

Utilizza `config-env/camel.env`, che imposta il profilo `test` e abilita il publisher Spring Kafka e la route Camel:

```text
APP_KAFKA_ENABLED=true
APP_CAMEL_ENABLED=true
KAFKA_BOOTSTRAP_SERVERS=localhost:9092
APP_CAMEL_KAFKA_GROUP_ID=spring-course-camel-product-events
APP_CAMEL_AUDIT_DIRECTORY=data/camel/audit
```

La variabile `JWT_SECRET` e le credenziali PostgreSQL sono incluse nel file di ambiente didattico come negli altri profili del repository. Non usare questi valori come segreti di produzione.

Avviare la configurazione `RUN CAMEL` da IntelliJ. La route è attiva solo in questa configurazione; le altre configurazioni continuano ad avere Camel disabilitato per default.

## 12. Prova end-to-end con Bruno

1. Avviare i container PostgreSQL e Kafka.
2. Avviare l'applicazione con `RUN CAMEL`.
3. Eseguire la richiesta `LOGIN` della collection Bruno e copiare il token.
4. Eseguire `CREATE Notebook` o `CREATE TV` su `/api/products`, con Bearer token.
5. Verificare che il prodotto venga salvato nel database.
6. Verificare nei log Spring Kafka la pubblicazione e ricezione dell'evento.
7. Verificare nei log Camel la ricezione del messaggio e il routing `CREATED`.
8. Ripetere con `UPDATE` e `DELETE`.

### Payload di esempio per la creazione

```json
{
  "name": "Samsung OLED",
  "description": "Televisione 4K",
  "price": 1499.99,
  "category": "TV",
  "brand": "Samsung"
}
```

### Risultato atteso

Dalla cartella principale del progetto:

```text
data/
└── camel/
    └── audit/
        ├── created/
        │   └── <productId>-<eventId>.json
        ├── updated/
        │   └── <productId>-<eventId>.json
        ├── deleted/
        │   └── <productId>-<eventId>.json
        ├── unknown/
        └── errors/
            └── camel-errors.log
```

Le cartelle vengono create dal componente File quando scrive il primo messaggio. La cartella `errors` compare solo se un messaggio termina nel canale di errore.

Ogni file di audit contiene il `ProductEvent` serializzato in JSON. `data/camel/` è esclusa dal versionamento Git.

## 13. Comandi per ispezionare Kafka

Elenco topic:

```powershell
docker exec -it spring-course-kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --list
```

Dettagli del topic:

```powershell
docker exec -it spring-course-kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --describe --topic spring-course.product-events
```

Consumer group Camel e relativi offset:

```powershell
docker exec -it spring-course-kafka /opt/kafka/bin/kafka-consumer-groups.sh --bootstrap-server localhost:9092 --describe --group spring-course-camel-product-events
```

Consumer group Spring Kafka:

```powershell
docker exec -it spring-course-kafka /opt/kafka/bin/kafka-consumer-groups.sh --bootstrap-server localhost:9092 --describe --group spring-course-product-events
```

Per vedere i record dal terminale:

```powershell
docker exec -it spring-course-kafka /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic spring-course.product-events --from-beginning --property print.key=true --property key.separator=" | "
```

Se si è già avviato Camel in precedenza, il gruppo ha offset salvati e riprende dalla posizione confermata. `autoOffsetReset=earliest` vale solo quando il gruppo non possiede un offset valido. Per ripetere il laboratorio dall'inizio si può fermare l'applicazione e cancellare il group ID dimostrativo:

```powershell
docker exec -it spring-course-kafka /opt/kafka/bin/kafka-consumer-groups.sh --bootstrap-server localhost:9092 --delete --group spring-course-camel-product-events
```

Il gruppo non può essere cancellato mentre ha consumer attivi. In alternativa è possibile impostare un nuovo `APP_CAMEL_KAFKA_GROUP_ID` prima di riavviare l'applicazione.

## 14. Troubleshooting

| Sintomo | Possibile causa e controllo |
|---|---|
| Non compare nessun log Camel | Verificare `APP_CAMEL_ENABLED=true` e la route `ProductEventCamelRoute` |
| Non vengono pubblicati eventi | Verificare `APP_KAFKA_ENABLED=true` e la disponibilità del broker |
| La route segnala `NoSuchEndpointException: kafka` | Verificare che `camel-kafka-starter` sia presente nel POM |
| La route segnala `NoSuchDataFormatException` | Verificare `camel-jackson3-starter` e la corrispondente versione Camel |
| La route non riceve gli eventi già prodotti | Verificare il group ID e i suoi offset; per un gruppo nuovo `earliest` legge i record ancora conservati |
| I file finiscono nella cartella sbagliata | Controllare `APP_CAMEL_AUDIT_DIRECTORY` e la working directory di IntelliJ |
| La route fallisce durante la conversione JSON | Controllare il formato e i campi del `ProductEvent`, il mapper Jackson 3 e i log di errore |
| Il gruppo non può essere cancellato | Fermare prima l'applicazione Camel e ripetere il comando |

## 15. Camel, Spring Kafka e Kafka: ruoli diversi

| Tecnologia | Ruolo nel progetto |
|---|---|
| Spring Kafka `KafkaTemplate` | Pubblica il `ProductEvent` nel topic |
| Kafka Broker | Memorizza e distribuisce il record |
| Spring Kafka `@KafkaListener` | Consumer applicativo già esistente |
| Apache Camel | Consuma lo stesso topic con un altro gruppo, applica EIP e scrive i file di audit |
| Jackson 3 | Converte JSON ↔ `ProductEvent` |
| File component | Scrive il risultato nelle cartelle di audit |

Camel può anche usare il componente Kafka per produrre verso un altro topic; in questa lezione lo usiamo come consumer e il componente File come destinazione, per mostrare in modo concreto il routing tra tecnologie differenti.

## 16. Limiti architetturali da discutere

Questo laboratorio è dimostrativo, non una soluzione production-ready.

1. **Publisher dopo commit:** il listener `AFTER_COMMIT` evita di pubblicare eventi di transazioni annullate, ma non rende atomici il commit PostgreSQL e l'invio a Kafka. Il Transactional Outbox Pattern affronta il problema.
2. **Consegna e duplicati:** in sistemi distribuiti un evento può essere elaborato più di una volta. Gli output e gli effetti devono essere idempotenti.
3. **File system locale:** le cartelle di audit sono locali alla macchina che esegue Spring Boot e non sono una destinazione condivisa o altamente disponibile.
4. **Retry:** ripetere ogni eccezione non è sempre corretto. In produzione si distinguono errori temporanei da errori permanenti e si configura un DLT appropriato.
5. **Consumer group:** cambiare group ID crea una nuova identità di consumo. Gli offset sono mantenuti separatamente da Kafka per ogni gruppo.
6. **Ordine:** Kafka garantisce l'ordine all'interno di una partizione, non un ordine globale tra tutte le partizioni.

## 17. Esercitazioni

### Esercizio 1 – Filtro per categoria

Modificare la route per inviare alla cartella `data/camel/audit/high-value` solo gli eventi con `price` maggiore di 1.000.

Suggerimento: usare `filter` o aggiungere una condizione al `choice`.

### Esercizio 2 – Routing per categoria prodotto

Creare un nuovo header `productCategory` e instradare gli eventi `TV` e `notebook` in cartelle differenti.

### Esercizio 3 – Multicast

Per gli eventi `CREATED`, scrivere il file e inviare anche un log di audit distinto. Usare `multicast` o due endpoint `to` consecutivi quando il comportamento richiesto è sequenziale.

### Esercizio 4 – Normalizzazione del messaggio

Creare un DTO `ProductAuditRecord` che contenga soltanto `eventId`, `productId`, `eventType` e `occurredAt`. Trasformare `ProductEvent` nel nuovo DTO prima di scrivere il JSON.

### Esercizio 5 – Error handling selettivo

Sostituire la gestione generica con una `onException` per una specifica eccezione funzionale e confrontare `handled(true)` con `continued(true)`.

## 18. Domande di verifica

1. Qual è la differenza tra un broker e un framework di integrazione?
2. Che cosa definisce una route Camel?
3. Qual è la differenza tra endpoint consumer ed endpoint producer?
4. Che cosa contiene un `Exchange`?
5. A cosa servono body e headers?
6. Che cosa fa un Content-Based Router?
7. In che modo `filter` è diverso da `choice`?
8. Che cosa realizza `split` e quando può essere utile `multicast`?
9. Perché la route Camel usa un group ID diverso da quello di Spring Kafka?
10. Cosa succede se il group ID Camel viene cambiato?
11. Perché la route legge JSON come stringa prima di applicare Jackson 3?
12. Qual è la differenza tra un Dead Letter Channel di Camel e un Kafka Dead Letter Topic?
13. Perché `AFTER_COMMIT` da solo non garantisce la consegna dell'evento?
14. In quali casi si introdurrebbe un Transactional Outbox Pattern?

## 19. File del repository coinvolti

| File | Responsabilità |
|---|---|
| `pom.xml` | BOM e starter Apache Camel |
| `src/main/resources/application.properties` | Flag e parametri Camel |
| `src/main/java/com/example/spring_course/camel/route/ProductEventCamelRoute.java` | Route Kafka → JSON → routing → file |
| `src/main/java/com/example/spring_course/service/ProductService.java` | Crea e pubblica gli eventi applicativi |
| `src/main/java/com/example/spring_course/kafka/model/ProductEvent.java` | Modello condiviso del messaggio |
| `src/main/java/com/example/spring_course/kafka/producer/ProductEventKafkaPublisher.java` | Pubblica il messaggio su Kafka |
| `src/main/java/com/example/spring_course/kafka/consumer/ProductEventKafkaConsumer.java` | Consumer Spring Kafka preesistente |
| `src/main/java/com/example/spring_course/kafka/config/KafkaTopicConfig.java` | Creazione del topic |
| `.run/RUN CAMEL.run.xml` | Run Configuration IntelliJ per la lezione |
| `config-env/camel.env` | Variabili ambiente della lezione |
| `docs/images/Apache_Camel_Infografica.png` | Schema visuale della lezione |

## 20. Riferimenti ufficiali

- [Apache Camel – Spring Boot 4.23](https://camel.apache.org/camel-spring-boot/4.23.x/spring-boot.html)
- [Apache Camel – Spring Boot starters](https://camel.apache.org/camel-spring-boot/4.23.x/)
- [Apache Camel – Kafka component](https://camel.apache.org/components/4.23.x/kafka-component.html)
- [Apache Camel – JSON Jackson 3 data format](https://camel.apache.org/components/4.23.x/dataformats/jackson3-dataformat.html)
- [Apache Camel – File component](https://camel.apache.org/components/4.23.x/file-component.html)
- [Apache Camel – EIP patterns](https://camel.apache.org/components/4.23.x/eips/)
- [Apache Camel 4.23.0 release notes](https://camel.apache.org/releases/release-4.23.0/)

---

**Messaggio chiave della lezione:** Kafka distribuisce i messaggi; Camel descrive e governa il percorso che quei messaggi devono seguire tra sistemi e componenti differenti.
