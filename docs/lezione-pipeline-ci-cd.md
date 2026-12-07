# Lezione – Pipeline CI/CD con GitHub Actions e Docker

**Progetto di riferimento:** Spring Course  
**Stack:** Java 25, Spring Boot 4.1.1, Maven Wrapper, GitHub Actions, Docker e GitHub Container Registry (GHCR).  
**Durata suggerita:** 2 ore e 30 minuti.

## 1. Obiettivi

Al termine della lezione lo studente sarà in grado di:

- spiegare la differenza tra Continuous Integration, Continuous Delivery e Continuous Deployment;
- descrivere le fasi di una pipeline;
- configurare una pipeline GitHub Actions per un progetto Maven;
- eseguire build e test automatici a ogni push e pull request;
- utilizzare variabili d'ambiente e secret senza inserirli nel repository;
- costruire un'immagine Docker solo dopo il superamento dei controlli;
- pubblicare una release su GitHub Container Registry;
- leggere i log di una pipeline e diagnosticare un errore.

## 2. Il problema: cosa succede senza CI/CD?

Immaginiamo che più sviluppatori lavorino allo stesso progetto Spring Boot. Ognuno modifica il codice sul proprio computer, esegue test in modo non uniforme e consegna le modifiche a fine giornata. I problemi emergono tardi: dipendenze incompatibili, test falliti, configurazioni mancanti o un'immagine Docker che non parte.

Una pipeline automatizza controlli ripetibili e rende visibile il risultato a tutto il team. Non elimina la necessità di scrivere buoni test e non garantisce da sola che il software sia privo di difetti.

## 3. CI, Continuous Delivery e Continuous Deployment

| Concetto | Significato | Esempio in questa lezione |
|---|---|---|
| **Continuous Integration (CI)** | Integrare frequentemente le modifiche e verificare automaticamente che il progetto sia valido | A ogni push o pull request: compilazione e test Maven |
| **Continuous Delivery** | Mantenere il software sempre pronto per essere rilasciato, con un artefatto distribuibile | Immagine Docker costruita e pronta per il rilascio |
| **Continuous Deployment** | Pubblicare automaticamente in produzione ogni modifica che supera i controlli | Non implementato nel laboratorio: richiederebbe un ambiente di deploy |

Nel nostro esempio la pipeline implementa CI e una parte del processo di Delivery: pubblica l'immagine Docker quando viene creato un tag di versione. Non effettua il deploy automatico su un server o su Kubernetes. È importante non confondere la pubblicazione dell'immagine con il rilascio in produzione.

## 4. Anatomia di una pipeline

Una pipeline è un insieme di job composti da step. Un job viene eseguito su un runner, cioè una macchina che esegue i comandi e le action dichiarate nel workflow.

Elementi principali di GitHub Actions:

- **Workflow:** il processo automatizzato, definito in un file YAML sotto `.github/workflows/`.
- **Event / trigger:** l'evento che avvia il workflow, ad esempio `push`, `pull_request` o `workflow_dispatch`.
- **Runner:** la macchina che esegue il job, nel nostro caso `ubuntu-latest`.
- **Job:** un gruppo di step eseguiti sul runner. Job differenti possono essere collegati con `needs`.
- **Step:** un singolo comando oppure un'azione riutilizzabile (`uses`).
- **Artifact:** un file prodotto da un job e conservato o passato ad altri job. Nel nostro esempio l'immagine viene pubblicata in un registry, non caricata come artifact GitHub.
- **Secret:** un valore riservato fornito dal sistema CI senza inserirlo nel codice sorgente.

## 5. Flusso della pipeline del corso

Il workflow è salvato in `.github/workflows/ci-cd.yml`.

```mermaid
flowchart TD
    A[Push o Pull Request] --> B[Job verify]
    B --> C[Checkout repository]
    C --> D[Setup Java 25 e cache Maven]
    D --> E[./mvnw clean verify]
    E --> F{Build e test OK?}
    F -- No --> G[Pipeline fallita: correggere il codice]
    F -- Sì --> H{È un tag v*?}
    H -- No --> I[CI completata]
    H -- Sì --> J[Build immagine Docker]
    J --> K[Login GHCR]
    K --> L[Push immagine versionata]
```

Il job `publish-image` contiene `needs: verify`: non può partire se `verify` fallisce. Inoltre viene eseguito soltanto quando il riferimento Git è un tag che inizia con `v`.

## 6. Perché usare Maven Wrapper?

Nel repository è presente `mvnw` (e `mvnw.cmd` su Windows). Il wrapper scarica e usa la versione Maven dichiarata in `.mvn/wrapper/maven-wrapper.properties`.

Questo evita di dipendere dalla versione Maven installata sul computer dello sviluppatore o sul runner. La pipeline usa quindi:

```bash
./mvnw --version
./mvnw -B -ntp clean verify
```

- `-B`: modalità batch, adatta a log non interattivi;
- `-ntp`: disabilita la visualizzazione della progress bar di download;
- `clean`: rimuove i risultati delle build precedenti;
- `verify`: esegue le fasi Maven precedenti e i controlli associati, inclusi i test configurati.

## 7. Analisi del workflow

### 7.1 Trigger

```yaml
on:
  push:
    branches: [main, master]
    tags: ['v*']
  pull_request:
    branches: [main, master]
  workflow_dispatch:
```

La pipeline parte quando si aggiorna `main` o `master`, quando viene aperta/aggiornata una pull request verso questi branch, quando viene creato un tag `v*` o quando viene avviata manualmente dalla scheda Actions.

### 7.2 Job di verifica

Il job usa `ubuntu-latest`, configura Java 25 Temurin e abilita la cache Maven tramite `actions/setup-java`. In seguito esegue il Maven Wrapper.

Il progetto ha test d'integrazione con Testcontainers per PostgreSQL e MongoDB. Il runner GitHub-hosted mette a disposizione Docker, necessario a Testcontainers. È inoltre configurato un servizio PostgreSQL sulla porta host `5433`, perché il test di caricamento del contesto usa la configurazione datasource standard del progetto. Il profilo `test` disabilita Kafka e Camel.

La variabile `JWT_SECRET` è impostata nel job con una chiave dimostrativa Base64 di 32 byte. Serve esclusivamente a creare il contesto Spring durante i test: non è una chiave da usare in produzione.

### 7.3 Job di pubblicazione

Il job di pubblicazione:

1. attende il successo di `verify`;
2. parte solo per tag `v*`;
3. configura Docker Buildx;
4. calcola tag e label dell'immagine;
5. effettua il login a GHCR usando `GITHUB_TOKEN`;
6. costruisce l'immagine dal `Dockerfile` e la pubblica.

Il token è fornito automaticamente da GitHub Actions. Il job riceve `packages: write`, mentre il job di verifica ha soltanto `contents: read`: si applica il principio del privilegio minimo.

## 8. Dockerfile e .dockerignore

Il `Dockerfile` del progetto usa una build multi-stage:

- nello stage `build` usa Maven con JDK 25 e crea il JAR;
- nello stage finale usa una JRE 25 più leggera e copia soltanto il JAR;
- espone la porta 8080 e avvia l'applicazione con `java -jar`.

Il file `.dockerignore` evita di inviare al contesto Docker directory non necessarie come `.git`, `.idea`, `.github` e `target`. Riduce il contesto e impedisce di includere accidentalmente file locali non necessari.

La pipeline esegue i test prima del build dell'immagine. Il Dockerfile usa `-DskipTests` durante la creazione del JAR perché i test sono già stati eseguiti nel job `verify`.

## 9. GitHub Container Registry (GHCR)

GHCR è il registry di GitHub per immagini OCI/Docker. L'immagine viene pubblicata con un nome simile a:

```text
ghcr.io/NOME_OWNER/spring-course:v1.0.0
ghcr.io/NOME_OWNER/spring-course:sha-<commit>
```

Il valore `NOME_OWNER` corrisponde al proprietario del repository (utente o organizzazione). Il nome dell'immagine viene normalizzato dall'action metadata; è comunque buona pratica usare nomi repository e package in minuscolo.

Dopo la pubblicazione, il package è visibile nella sezione Packages dell'account o dell'organizzazione GitHub. La visibilità del package e i permessi di accesso vanno verificati nelle impostazioni del package.

## 10. Laboratorio: preparare GitHub

1. Creare un repository GitHub e caricare il progetto Spring Course.
2. Verificare che il branch predefinito sia `main` oppure `master`.
3. Assicurarsi che siano versionati `.github/workflows/ci-cd.yml`, `Dockerfile`, `.dockerignore`, `pom.xml`, `mvnw` e `.mvn/wrapper/`.
4. Non versionare file `.env` con password o chiavi reali.
5. Aprire la scheda **Actions** e verificare che GitHub Actions sia abilitato.
6. Fare un push sul branch principale o aprire una pull request.

Il workflow non richiede secret GitHub aggiuntivi per la pubblicazione: utilizza `GITHUB_TOKEN`, con il permesso `packages: write` limitato al job di publish.

## 11. Laboratorio: eseguire la CI

Da terminale, nella root del repository:

```bash
git status
git add .
git commit -m "feat: add CI pipeline"
git push origin main
```

Aprire GitHub → **Actions** → **Spring Course - CI/CD**. Espandere il job `verify` e leggere gli step:

- checkout;
- configurazione Java;
- versione Java/Maven;
- build e test.

Se un test fallisce, il job diventa rosso e la pubblicazione dell'immagine non viene eseguita.

## 12. Laboratorio: simulare una release

Dopo che il workflow sul branch principale è verde:

```bash
git tag v1.0.0
git push origin v1.0.0
```

Il tag avvia nuovamente la verifica. Se `verify` termina correttamente, parte `publish-image` e viene pubblicata l'immagine su GHCR.

Per scaricare l'immagine (sostituire `NOME_OWNER` con il proprietario effettivo):

```bash
docker pull ghcr.io/NOME_OWNER/spring-course:v1.0.0
```

L'immagine può essere privata: in tal caso occorre autenticarsi al registry con un token che abbia i permessi di lettura del package.

## 13. Diagnostica degli errori

| Sintomo | Possibile causa | Controllo |
|---|---|---|
| `./mvnw: Permission denied` | Wrapper senza permesso di esecuzione | `chmod +x mvnw` e commit del bit eseguibile |
| Errore Java version | Versione JDK diversa da quella richiesta | Controllare `actions/setup-java` e `java -version` |
| Testcontainers non avvia i container | Docker non disponibile o test configurati male | Verificare log Testcontainers e disponibilità Docker sul runner |
| Connessione PostgreSQL rifiutata | Service container non pronto o porta errata | Controllare porta `5433` e health check del servizio |
| `JWT_SECRET` mancante o non valida | Variabile non definita o Base64 troppo corta | Verificare env del job; usare solo una chiave di test dedicata |
| `denied: permission_denied` su GHCR | Permessi `packages: write` mancanti | Controllare `permissions` del job e policy dell'organizzazione |
| L'immagine non viene pubblicata | Tag non conforme o `verify` fallito | Il tag deve iniziare con `v`; controllare `needs` e log del job |

## 14. Sicurezza e buone pratiche

- Non inserire password, token o chiavi private nei file YAML o nel repository.
- Usare GitHub Secrets o token temporanei con permessi minimi per credenziali esterne.
- Limitare i permessi del `GITHUB_TOKEN` al job che ne ha bisogno.
- Proteggere il branch principale con pull request e required status checks.
- Non pubblicare immagini da pull request non fidate usando credenziali di scrittura.
- Preferire tag immutabili/versionati e associare l'immagine a un commit.
- Per ambienti reali, aggiungere scansione delle vulnerabilità, SBOM, firma delle immagini e approvazioni per il deploy.
- Non confondere `docker build`/`docker push` con un deploy: per distribuire serve un ambiente target e una strategia di rilascio/rollback.

## 15. Esercitazione guidata

**Obiettivo:** modificare il workflow per eseguire un controllo aggiuntivo prima della pubblicazione.

1. Aggiungere uno step che stampa `mvnw --version` (già presente) e `java -version`.
2. Aggiungere un controllo statico o un plugin Maven disponibile nel progetto, motivando la scelta.
3. Fare una modifica volutamente errata a un test e verificare che la pipeline fallisca.
4. Ripristinare il test e verificare che la pipeline torni verde.
5. Creare il tag `v1.0.1` e verificare la pubblicazione su GHCR.
6. Scaricare l'immagine e controllare i tag disponibili.

**Domanda di approfondimento:** come modificheresti il flusso per pubblicare automaticamente in un ambiente di staging dopo il push dell'immagine, ma richiedere un'approvazione manuale prima della produzione?

## 16. Quiz di verifica

1. Qual è la differenza tra CI e CD?
2. Quale evento GitHub avvia il workflow quando viene aperta una pull request?
3. A cosa serve `needs: verify` nel job di pubblicazione?
4. Perché utilizziamo Maven Wrapper invece del comando `mvn`?
5. Perché i test d'integrazione con Testcontainers richiedono Docker?
6. Dove devono essere conservate le credenziali?
7. Quale differenza c'è tra pubblicare un'immagine Docker e distribuire un'applicazione?
8. Perché il job `publish-image` ha `packages: write` ma il job `verify` no?

## 17. Riepilogo

La pipeline del progetto realizza due percorsi:

- **Push / Pull Request:** checkout → Java 25 → Maven Wrapper → build e test.
- **Tag `v*`:** verifica completa → build Docker → push su GHCR.

La pipeline rende automatici controlli e packaging, ma non sostituisce test significativi, review del codice, gestione dei segreti e decisioni operative sul rilascio.

## 18. Riferimenti ufficiali

- GitHub Actions: https://docs.github.com/actions
- Workflow syntax: https://docs.github.com/actions/writing-workflows/workflow-syntax-for-github-actions
- actions/setup-java: https://github.com/actions/setup-java
- Docker Build Push Action: https://github.com/docker/build-push-action
- GitHub Container Registry: https://docs.github.com/packages/working-with-a-github-packages-registry/working-with-the-container-registry
- Maven Wrapper: https://maven.apache.org/wrapper/
