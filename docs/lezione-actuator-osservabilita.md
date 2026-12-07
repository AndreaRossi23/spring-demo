# Lezione – Spring Boot Actuator e osservabilità

**Progetto di riferimento:** Spring Course  
**Stack:** Java 25, Spring Boot 4.1.1, Spring MVC, Spring Security JWT, PostgreSQL, Kafka, Micrometer, Prometheus e Grafana.  
**Durata suggerita:** 2 ore e 30 minuti.

## 1. Obiettivi

Al termine della lezione lo studente sarà in grado di:

- spiegare la differenza tra monitoraggio e osservabilità;
- distinguere metriche, log e trace;
- esporre endpoint operativi con Spring Boot Actuator;
- leggere lo stato di salute dell'applicazione e dei componenti controllati;
- consultare metriche JVM e HTTP tramite Micrometer;
- aggiungere una metrica applicativa;
- esporre le metriche a Prometheus e visualizzarle in Grafana;
- distinguere liveness e readiness probe;
- proteggere gli endpoint diagnostici.

## 2. Perché serve l'osservabilità?

Un'applicazione può compilare e avviarsi correttamente, ma avere problemi mentre lavora: richieste lente, errori intermittenti, memoria esaurita, database non raggiungibile, consumer Kafka in difficoltà.

L'osservabilità permette di capire cosa succede all'interno di un sistema a partire dai segnali che produce. I tre segnali principali sono:

| Segnale | Domanda a cui risponde | Esempio |
|---|---|---|
| **Metriche** | Quanto spesso / quanto è grande / quanto dura? | richieste al secondo, latenza p95, heap usato |
| **Log** | Che cosa è successo? | errore durante il salvataggio del prodotto |
| **Trace** | Attraverso quali componenti è passata una richiesta e quanto ha impiegato ogni tratto? | Controller → PostgreSQL → Kafka |

I tre segnali sono complementari. Una metrica può far scattare un allarme; i log aiutano a trovare il messaggio di errore; una trace mostra dove la richiesta ha speso il proprio tempo.

> In questa esercitazione configuriamo concretamente Actuator, Micrometer, Prometheus e Grafana, oltre a una metrica di dominio. I log sono quelli SLF4J già usati dal progetto. Il tracing distribuito viene spiegato concettualmente, ma non viene aggiunto un collector/tracing backend in questa versione del laboratorio.

## 3. Che cos'è Spring Boot Actuator?

Actuator è il modulo Spring Boot che espone endpoint operativi per ispezionare e gestire l'applicazione durante l'esecuzione. Non sostituisce il codice applicativo e non è una dashboard: rende disponibili informazioni che strumenti esterni possono consultare.

La dipendenza aggiunta nel `pom.xml` è:

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-actuator</artifactId>
</dependency>
```

Per esportare metriche in formato Prometheus aggiungiamo anche:

```xml
<dependency>
    <groupId>io.micrometer</groupId>
    <artifactId>micrometer-registry-prometheus</artifactId>
    <scope>runtime</scope>
</dependency>
```

## 4. Endpoint Actuator più utili

Con la configurazione del progetto la base URL è `http://localhost:8080/actuator`.

| Endpoint | Utilizzo |
|---|---|
| `/health` | Stato complessivo dell'applicazione e dei componenti che forniscono un health indicator |
| `/health/liveness` | Indica se il processo applicativo è vivo |
| `/health/readiness` | Indica se l'applicazione è pronta a ricevere traffico |
| `/info` | Informazioni descrittive dell'applicazione |
| `/metrics` | Elenco delle metriche disponibili e dettaglio di una metrica |
| `/prometheus` | Esposizione delle metriche nel formato che Prometheus può raccogliere |

Altri endpoint esistenti includono `beans`, `conditions`, `env`, `loggers`, `mappings`, `scheduledtasks`, `threaddump` e `heapdump`. Non vanno esposti indiscriminatamente: possono rivelare configurazioni, dettagli interni o dati sensibili. Per questa lezione esponiamo soltanto `health`, `info`, `metrics` e `prometheus`.

## 5. Configurazione del progetto

Nel file `src/main/resources/application.properties` è stata aggiunta la configurazione:

```properties
management.endpoints.web.base-path=/actuator
management.endpoints.web.exposure.include=health,info,metrics,prometheus
management.endpoint.health.show-details=when-authorized
management.endpoint.health.probes.enabled=true
management.endpoint.health.group.readiness.include=readinessState,db
management.endpoint.health.group.liveness.include=livenessState
management.info.env.enabled=true
info.app.name=Spring Course
info.app.description=Progetto didattico Spring Boot
info.app.version=0.0.1-SNAPSHOT
management.endpoints.access.default=read-only
```

Punti da spiegare:

- `exposure.include` decide quali endpoint sono raggiungibili via HTTP;
- `show-details=when-authorized` evita di mostrare dettagli di salute a chiunque;
- `probes.enabled=true` abilita gli indicatori liveness e readiness;
- il gruppo readiness include anche `db`, quindi il controllo considera la disponibilità del database;
- `management.endpoints.access.default=read-only` limita gli endpoint esposti a operazioni di lettura.

## 6. Sicurezza degli endpoint

Il progetto ha già una `SecurityFilterChain` stateless con JWT. Quando si definisce una propria `SecurityFilterChain`, non bisogna dare per scontato che Spring Boot applichi automaticamente le regole di sicurezza Actuator desiderate: occorre integrarle nella configurazione esistente.

Nel laboratorio:

- `/actuator/health`, `/actuator/health/**` e `/actuator/info` sono pubblici per i controlli locali;
- `/actuator/prometheus` è accessibile senza token affinché Prometheus possa effettuare lo scrape;
- gli altri `/actuator/**`, incluso `/actuator/metrics`, richiedono il ruolo `ADMIN`.

La regola è esplicita nella classe `config/SecurityConfig.java`.

**Nota di sicurezza:** la configurazione è pensata per un ambiente didattico locale. In produzione l'endpoint Prometheus dovrebbe essere raggiungibile solo dalla rete/identità del sistema di monitoraggio, oppure protetto con un meccanismo adatto all'infrastruttura. Non esporre pubblicamente gli endpoint diagnostici e non usare credenziali demo.

## 7. Health check: UP, DOWN, liveness e readiness

`/actuator/health` restituisce uno stato sintetico. Lo stato può essere `UP`, `DOWN`, `OUT_OF_SERVICE` o `UNKNOWN`.

- **Liveness:** risponde alla domanda “il processo è vivo?”. Se fallisce, un orchestratore come Kubernetes può riavviare il container.
- **Readiness:** risponde alla domanda “l'applicazione è pronta a ricevere richieste?”. Se fallisce, l'orchestratore può smettere di inviarle traffico senza necessariamente riavviare il processo.

Non bisogna inserire indiscriminatamente tutte le dipendenze esterne nella liveness: se il database è temporaneamente indisponibile, riavviare continuamente l'applicazione può peggiorare la situazione. Il database è invece incluso nel readiness group di questo laboratorio.

Comandi PowerShell:

```powershell
Invoke-RestMethod http://localhost:8080/actuator/health
Invoke-RestMethod http://localhost:8080/actuator/health/liveness
Invoke-RestMethod http://localhost:8080/actuator/health/readiness
Invoke-RestMethod http://localhost:8080/actuator/info
```

## 8. Micrometer: la facciata delle metriche

Micrometer offre un'API uniforme per registrare metriche senza legare il codice applicativo a un singolo sistema di monitoraggio. Spring Boot configura un `MeterRegistry`; la presenza di `micrometer-registry-prometheus` aggiunge il registry Prometheus.

Metriche automatiche tipiche:

- richieste HTTP (`http.server.requests`);
- memoria JVM (`jvm.memory.used` e metriche correlate);
- garbage collection;
- thread;
- connessioni e pool, quando il componente è supportato e strumentato.

Per consultare le metriche:

```powershell
Invoke-RestMethod http://localhost:8080/actuator/metrics
Invoke-RestMethod http://localhost:8080/actuator/metrics/jvm.memory.used
Invoke-RestMethod http://localhost:8080/actuator/metrics/http.server.requests
```

L'endpoint `/metrics` è protetto da ruolo ADMIN nel progetto. Per provarlo da Bruno/Postman, prima ottenere un JWT con il flusso di login già presente e inviare `Authorization: Bearer <token>`.

## 9. Aggiungere una metrica di dominio

Le metriche infrastrutturali non spiegano da sole l'attività di business. Nel progetto aggiungiamo il contatore `spring.course.product.events`, con il tag `event_type` che può assumere soltanto `CREATED`, `UPDATED` o `DELETED`.

Classe aggiunta: `observability/ProductEventMetrics.java`.

```java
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
```

Il listener incrementa il contatore dopo il commit della transazione, così un rollback non viene contato come evento prodotto confermato.

**Cardinalità:** i tag devono avere un insieme limitato di valori. Non usare come tag `productId`, email, username o valori arbitrari: creerebbero moltissime serie temporali e potrebbero esporre dati personali.

La metrica si può interrogare via `/actuator/metrics/spring.course.product.events` con un token ADMIN. Nel formato Prometheus il nome viene normalizzato, ad esempio `spring_course_product_events_total`.

## 10. Prometheus: raccogliere le metriche

Prometheus è un sistema di monitoraggio che raccoglie periodicamente metriche dagli endpoint esposti dalle applicazioni (modello pull/scrape) e le conserva come serie temporali.

File aggiunto: `config/prometheus/prometheus.yml`.

```yaml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

scrape_configs:
  - job_name: spring-course
    metrics_path: /actuator/prometheus
    static_configs:
      - targets: ["host.docker.internal:8080"]
```

`host.docker.internal` permette al container Prometheus, su Docker Desktop per Windows/macOS, di raggiungere l'applicazione avviata sulla macchina host. Il mapping `extra_hosts` è presente nel servizio Compose per compatibilità con ambienti Linux recenti.

## 11. Grafana: dashboard e visualizzazione

Grafana legge i dati da Prometheus e li presenta tramite dashboard. Nel progetto sono stati aggiunti:

- provisioning automatico del datasource Prometheus;
- provisioning della dashboard `Spring Course - Observability`;
- pannelli per request rate, latenza p95, eventi prodotto e heap JVM.

La dashboard è in `config/grafana/dashboards/spring-course-overview.json`.

## 12. Avvio del laboratorio

### 12.1 Avviare PostgreSQL, Prometheus e Grafana

Da PowerShell, nella root del progetto:

```powershell
docker compose up -d postgres-db prometheus grafana
```

Kafka non è necessario per provare Actuator e le metriche base. Se si vogliono provare anche i flussi Kafka, avviare il relativo servizio come nelle lezioni precedenti.

### 12.2 Avviare Spring Boot

Avviare la configurazione IntelliJ `RUN TEST` oppure la configurazione di ambiente che utilizza PostgreSQL e `JWT_SECRET`. Non avviare l'applicazione senza la variabile richiesta `JWT_SECRET`.

### 12.3 Aprire gli strumenti

| Strumento | URL | Credenziali laboratorio |
|---|---|---|
| Actuator Health | `http://localhost:8080/actuator/health` | Nessuna |
| Actuator Info | `http://localhost:8080/actuator/info` | Nessuna |
| Prometheus | `http://localhost:9090` | Nessuna |
| Grafana | `http://localhost:3000` | `admin` / `admin` |

Al primo accesso Grafana potrebbe chiedere di cambiare la password. Le credenziali sono solo per il laboratorio locale.

In Prometheus aprire **Status → Targets** e verificare che il target `spring-course` sia `UP`. In Grafana aprire la cartella **Spring Course** e la dashboard **Spring Course - Observability**.

### 12.4 Generare traffico

Usare le richieste Bruno già presenti nel progetto:

- creare alcuni prodotti;
- aggiornare un prodotto;
- leggere più volte un prodotto;
- cancellare un prodotto.

Attendere uno o due intervalli di scrape e osservare i pannelli. Le metriche HTTP e JVM vengono raccolte automaticamente; il contatore di dominio cresce con gli eventi prodotto confermati.

## 13. Log e correlazione

Il progetto usa già SLF4J. Un log dovrebbe rispondere a: quando è successo, a quale operazione si riferisce, quale componente lo ha prodotto e quale errore è avvenuto.

Esempio:

```java
log.info("Product created: id={}, category={}", product.getId(), product.getCategory());
log.error("Unable to publish product event: productId={}", productId, exception);
```

Non registrare password, JWT, token, dati personali non necessari o payload sensibili. Evitare anche di concatenare l'intero oggetto request se contiene dati riservati.

In sistemi distribuiti si aggiungono identificativi di correlazione (`traceId` e `spanId`) per collegare i log alla trace. Per produrre e visualizzare trace distribuite servono strumentazione/tracing bridge e un backend compatibile (per esempio OpenTelemetry Collector e un sistema di tracing). Questo laboratorio non configura ancora tale pipeline: è un'estensione successiva, non va confusa con il semplice logging.

## 14. Differenza tra monitoraggio e osservabilità

- **Monitoring:** controlla segnali noti e condizioni definite in anticipo (es. CPU oltre 90%, error rate oltre soglia).
- **Observability:** permette di investigare comportamenti non previsti combinando metriche, log e trace.

Esempio: Grafana mostra un aumento della latenza p95; Prometheus consente di esplorare le metriche nel tempo; i log aiutano a identificare gli errori; una trace, se configurata, mostra quale chiamata a valle ha causato il ritardo.

## 15. Troubleshooting

| Problema | Possibile causa / verifica |
|---|---|
| `/actuator/health` restituisce 401/403 | Controllare le regole in `SecurityConfig` e l'ordine dei matcher |
| `/actuator/metrics` restituisce 401/403 | È protetto: usare un JWT con ruolo ADMIN |
| `/actuator/prometheus` restituisce 404 | Verificare dipendenza `micrometer-registry-prometheus` e exposure include |
| Prometheus target `DOWN` | App non avviata, porta errata, endpoint non raggiungibile dal container o errore HTTP |
| Dashboard senza dati | Verificare target `UP`, attendere lo scrape, controllare le query e generare richieste |
| Health `DOWN` | Leggere i componenti indicati nei dettagli con un utente autorizzato; verificare PostgreSQL |
| Metrica custom assente | Creare un prodotto dopo l'avvio e verificare che la transazione abbia fatto commit |

Comandi utili:

```powershell
docker compose ps
docker compose logs -f prometheus
docker compose logs -f grafana
docker compose config
```

## 16. Esercitazione

1. Avviare PostgreSQL, Prometheus e Grafana.
2. Avviare Spring Course.
3. Verificare `/actuator/health`, `/liveness` e `/readiness`.
4. Consultare `/actuator/info`.
5. Autenticarsi come ADMIN e consultare `/actuator/metrics`.
6. Creare, aggiornare e cancellare almeno tre prodotti.
7. Verificare il contatore `spring.course.product.events`.
8. Aprire Prometheus e verificare che il target sia `UP`.
9. Aprire la dashboard Grafana e spiegare cosa rappresentano i quattro pannelli.
10. Fermare PostgreSQL e osservare la differenza tra liveness e readiness; riavviare poi PostgreSQL.

## 17. Domande di verifica

1. Qual è la differenza tra Actuator e Prometheus?
2. Che ruolo svolge Micrometer?
3. Perché non bisogna esporre tutti gli endpoint Actuator?
4. Qual è la differenza tra liveness e readiness?
5. Qual è la differenza tra metrica, log e trace?
6. Perché è rischioso usare `productId` come tag di una metrica?
7. Prometheus usa un modello push o pull nel setup mostrato?
8. Perché Grafana non raccoglie direttamente le metriche dall'applicazione?
9. Perché il contatore prodotto viene incrementato dopo il commit?
10. Cosa bisogna controllare quando un target Prometheus risulta `DOWN`?

## 18. Riepilogo architetturale

```text
Spring Boot application
  ├── Actuator
  │    ├── /health, /info
  │    ├── /metrics
  │    └── /prometheus
  ├── Micrometer
  │    ├── metriche JVM/HTTP
  │    └── spring.course.product.events
  └── SLF4J logs
          |
          v
      Prometheus  <--- scrape ogni 15 secondi
          |
          v
        Grafana  ---> dashboard e analisi
```

**Da ricordare:** Actuator espone informazioni operative; Micrometer raccoglie e astrae le metriche; Prometheus le memorizza; Grafana le visualizza. Log e trace completano il quadro dell'osservabilità.

## Riferimenti ufficiali

- Spring Boot Actuator – Endpoints: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html
- Spring Boot – Metrics: https://docs.spring.io/spring-boot/reference/actuator/metrics.html
- Micrometer: https://micrometer.io/docs
- Prometheus: https://prometheus.io/docs/introduction/overview/
- Grafana: https://grafana.com/docs/grafana/latest/
