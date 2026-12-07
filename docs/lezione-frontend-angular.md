# Lezione — Sviluppare un frontend con Angular partendo da zero

> Questa dispensa accompagna il codice già presente nella cartella `frontend/` del repository. Non è un manuale generico su Angular: ogni concetto viene introdotto per comprendere un file, una classe o una funzione realmente utilizzata in Spring Course.

---

# Parte 0 — Prima di iniziare: che cosa stiamo costruendo?

## 0.1 Il risultato finale

Il progetto contiene due applicazioni distinte:

- **Backend Spring Boot:** espone API HTTP, autentica gli utenti, applica le regole di business e legge/scrive i dati su PostgreSQL.
- **Frontend Angular:** mostra le pagine nel browser, raccoglie i dati dai form e chiama le API del backend.

L'utente non deve aprire Postgres né conoscere le classi Java. Utilizza il browser per registrarsi, effettuare il login e gestire il catalogo prodotti.

```text
┌───────────────────────────────┐
│ Browser                       │
│ http://localhost:4200         │
│                               │
│ Applicazione Angular          │
│ - Login / Registrazione       │
│ - Catalogo prodotti           │
│ - Form e validazioni          │
└───────────────┬───────────────┘
                │ richieste HTTP / JSON
                │ /api/...
                ▼
┌───────────────────────────────┐
│ Spring Boot                   │
│ http://localhost:8080         │
│                               │
│ - Controller REST             │
│ - Spring Security             │
│ - JWT                         │
│ - Service e Repository        │
└───────────────┬───────────────┘
                │ JDBC / JPA
                ▼
┌───────────────────────────────┐
│ PostgreSQL                    │
│ localhost:5433                │
└───────────────────────────────┘
```

Il frontend e il backend sono due processi indipendenti. È corretto avviare Spring Boot da IntelliJ e Angular da Visual Studio Code: non occorre che i due programmi vengano eseguiti nello stesso IDE.

## 0.2 Che cosa significa frontend?

Il **frontend** è la parte dell'applicazione con cui interagisce direttamente l'utente: pagine, menu, pulsanti, campi di testo, messaggi, tabelle e schede prodotto.

Il **backend** lavora dietro le quinte. Riceve richieste, controlla i permessi, applica le regole e restituisce risposte.

Esempio: quando l'utente salva un prodotto:

1. Angular legge i campi compilati.
2. Angular controlla che i dati rispettino le validazioni client-side.
3. Angular invia una richiesta HTTP `POST` a Spring Boot.
4. Spring Security verifica il JWT.
5. Il controller Java riceve il JSON.
6. Bean Validation controlla nuovamente i dati.
7. Il service salva il prodotto tramite JPA.
8. Spring Boot restituisce il prodotto creato in formato JSON.
9. Angular aggiorna la schermata.

**Regola fondamentale:** il browser non si collega direttamente a PostgreSQL. Il browser parla con le API, e le API parlano con il database.

## 0.3 I tre linguaggi fondamentali del browser

Per capire Angular occorre distinguere tre tecnologie che spesso vengono nominate insieme.

| Tecnologia | A cosa serve | Esempio nel progetto |
|---|---|---|
| HTML | Definisce la struttura e il significato dei contenuti | Un form, un input, un pulsante, una scheda prodotto |
| CSS | Definisce l'aspetto grafico e la disposizione | Colori, spaziature, griglia delle schede, responsive design |
| JavaScript | Aggiunge comportamento e interattività | Leggere un input, chiamare un'API, reagire a un clic |

Angular è un framework JavaScript/TypeScript che aiuta a organizzare applicazioni web complesse. Non elimina HTML e CSS: li utilizza insieme a TypeScript.

### Esempio senza Angular

```html
<h1>Catalogo prodotti</h1>
<button id="add">Aggiungi</button>
```

```javascript
const button = document.querySelector('#add');
button.addEventListener('click', () => {
  alert('Hai cliccato!');
});
```

HTML crea il pulsante. JavaScript trova il pulsante e reagisce al clic. In un'applicazione reale, gestire manualmente tutte le schermate, i dati, le chiamate HTTP e la navigazione diventerebbe complicato. Angular propone una struttura per organizzare tutto questo lavoro.

---

# Parte 1 — Preparare l'ambiente di sviluppo

## 1.1 Che cos'è Node.js e perché serve se Angular gira nel browser?

JavaScript è nato per essere eseguito nei browser. **Node.js** permette di eseguire JavaScript anche fuori dal browser, ad esempio nel terminale.

Durante lo sviluppo Angular utilizza Node.js per:

- eseguire Angular CLI;
- scaricare e gestire le librerie tramite npm;
- compilare TypeScript e i template;
- avviare il server di sviluppo;
- creare la build finale da distribuire.

L'applicazione compilata viene comunque eseguita nel browser. Node.js è soprattutto uno strumento dell'ambiente di sviluppo e di build; non è il server applicativo che sostituisce Spring Boot.

## 1.2 Che cos'è npm?

**npm** è il gestore dei pacchetti normalmente installato insieme a Node.js. Legge il file `package.json` e scarica le librerie richieste dal progetto.

Comandi di verifica:

```bash
node --version
npm --version
```

Comando di installazione delle dipendenze:

```bash
cd frontend
npm install
```

`npm install` legge `package.json` (e l'eventuale lock file), scarica le versioni compatibili delle librerie e crea `node_modules/`. La cartella `node_modules` contiene moltissimi file generati: non va normalmente modificata a mano e non va caricata su Git.

## 1.3 Attenzione alla versione di Node del laboratorio

Il `package.json` del progetto utilizza Angular `~21.2.0`, TypeScript `~5.9.3` e RxJS `~7.8.2`.

Per Angular 21 la matrice ufficiale indica queste famiglie Node supportate:

- Node `^20.19.0`;
- Node `^22.12.0`;
- Node `^24.0.0`.

Per questo repository utilizzare preferibilmente **Node 24 LTS** oppure una versione Node 22 che rispetti il minimo 22.12. Node 26 non rientra nella matrice di compatibilità di Angular 21: il fatto che `node -v` funzioni non garantisce che Angular 21 supporti quella versione.

La tabella ufficiale va sempre consultata prima di aggiornare Node o Angular: <https://angular.dev/reference/versions>.

Il corsista che ha installato Node 26.14.0 dovrà quindi passare a Node 24 (o Node 22.12+) per lavorare con la versione Angular fissata nel repository. Non installare una versione globale casuale di Angular CLI per risolvere un problema di compatibilità.

## 1.4 Visual Studio Code

Aprire la cartella principale del repository `spring-course`, non soltanto la cartella `frontend`.

Da terminale, se il comando `code` è configurato:

```bash
code .
```

In alternativa: **File → Open Folder…** e selezionare la cartella `spring-course`.

Estensione consigliata:

- **Angular Language Service**: aggiunge suggerimenti e diagnostica per template Angular e codice HTML.

L'estensione è un aiuto dell'editor; non è necessaria per eseguire l'applicazione.

## 1.5 Terminali da utilizzare

È possibile usare il terminale integrato di VS Code. Per questo progetto sono utili due terminali distinti:

- terminale 1: comandi Docker e/o backend;
- terminale 2: comandi Angular, dalla cartella `frontend`.

Su Windows si possono utilizzare PowerShell, CMD o Git Bash. La sintassi per impostare variabili d'ambiente cambia a seconda del terminale: la dispensa riporta i comandi necessari nelle sezioni dedicate.

---

# Parte 2 — Basi di JavaScript e TypeScript

Non è necessario diventare esperti di JavaScript prima di utilizzare Angular, ma è indispensabile riconoscere alcune costruzioni presenti nel codice.

## 2.1 Variabili: `const` e `let`

```typescript
const applicationName = 'Spring Course';
let counter = 0;
counter = counter + 1;
```

- `const` crea un riferimento che non può essere riassegnato.
- `let` crea una variabile che può essere riassegnata.
- Si preferisce `const` quando il valore non deve cambiare; si usa `let` quando deve essere riassegnato.

Nel codice Angular si incontrano molto spesso proprietà dichiarate con `readonly` e `const` perché rendono più chiaro quali riferimenti non devono cambiare.

## 2.2 Tipi primitivi

```typescript
const username: string = 'mario';
const age: number = 27;
const enabled: boolean = true;
const optionalValue: string | null = null;
```

Il simbolo `:` introduce il tipo. TypeScript verifica durante la compilazione che i valori usati siano compatibili con il tipo dichiarato.

`string | null` significa che la variabile può contenere una stringa oppure `null`. Il simbolo `|` rappresenta un **union type**.

## 2.3 Array e oggetti

```typescript
const categories: string[] = ['Periferiche', 'Hardware', 'Software'];

const product = {
  id: 1,
  name: 'Mechanical Keyboard',
  price: 89.90
};
```

`string[]` indica un array di stringhe. Un oggetto raggruppa proprietà correlate, come avviene in Java con una classe o un record, anche se il sistema di tipi di JavaScript/TypeScript è differente.

## 2.4 Interfacce: descrivere la forma dei dati

```typescript
interface Product {
  id: number;
  name: string;
  price: number;
}
```

L'interfaccia stabilisce quali proprietà deve avere un oggetto `Product` e di quale tipo sono.

Un'interfaccia TypeScript è un contratto utilizzato dal compilatore. Non crea automaticamente una classe Java, non genera una tabella e non valida i dati che arrivano dal server a runtime.

Nel progetto le interfacce sono utilizzate per mantenere coerenti le strutture JSON che Angular invia e riceve.

## 2.5 Funzioni e parametri tipizzati

```typescript
function formatPrice(value: number): string {
  return value.toFixed(2);
}
```

- `value: number` indica il tipo del parametro.
- `: string` dopo le parentesi indica il tipo restituito.
- `return` restituisce il risultato.

## 2.6 Funzioni freccia

```typescript
const double = (value: number): number => value * 2;
```

La funzione freccia (`=>`) è una forma compatta di funzione. Angular la utilizza spesso nei callback, ad esempio quando riceve una risposta HTTP.

```typescript
products => this.products.set(products)
```

Qui `products` è il parametro ricevuto dalla funzione; l'istruzione imposta il valore del signal `this.products`.

## 2.7 Classi e proprietà

```typescript
class ProductFormatter {
  private readonly currency = 'EUR';

  format(value: number): string {
    return `${value} ${this.currency}`;
  }
}
```

- `class` dichiara una classe.
- `private` limita l'accesso alla proprietà dall'esterno della classe.
- `readonly` impedisce di riassegnare la proprietà.
- `this` fa riferimento all'istanza corrente.
- I backtick permettono di inserire espressioni in una stringa con `${...}`: si chiama **template literal**.

I componenti e i service Angular sono classi TypeScript arricchite da decoratori o metadati Angular.

## 2.8 Optional chaining e nullish coalescing

Nel progetto compaiono espressioni come:

```typescript
const username = payload?.sub ?? null;
```

- `?.` (optional chaining) accede a una proprietà soltanto se l'oggetto precedente non è `null` o `undefined`.
- `??` (nullish coalescing) restituisce il valore a destra solo se quello a sinistra è `null` o `undefined`.

Sono utili perché alcune proprietà, ad esempio `description` e `brand`, possono essere assenti o nulle.

## 2.9 `map`, `filter`, `reduce` e `Set`

Il catalogo usa alcune funzioni degli array:

```typescript
const names = products.map(product => product.name);
const cheap = products.filter(product => product.price < 50);
const total = products.reduce((sum, product) => sum + product.price, 0);
const uniqueCategories = new Set(products.map(product => product.category));
```

- `map`: trasforma ogni elemento e restituisce un nuovo array.
- `filter`: mantiene solo gli elementi che rispettano una condizione.
- `reduce`: accumula gli elementi in un singolo risultato.
- `Set`: raccoglie valori unici, eliminando i duplicati.

Questi metodi non modificano direttamente il significato dei dati originali: restituiscono nuovi risultati o un accumulatore.

---

# Parte 3 — Come è organizzato Angular

## 3.1 Che cos'è Angular?

Angular è un framework per costruire applicazioni web. Fornisce una struttura condivisa per:

- suddividere la UI in componenti;
- collegare dati e HTML;
- gestire la navigazione;
- creare e validare form;
- effettuare richieste HTTP;
- condividere logica tramite servizi;
- gestire lo stato dell'interfaccia.

Nel repository viene utilizzato lo stile **standalone**: i componenti dichiarano direttamente le dipendenze necessarie, senza un `AppModule` tradizionale.

## 3.2 Angular CLI

Angular CLI è lo strumento a riga di comando per creare, avviare, testare e compilare progetti Angular.

In questo repository non serve installare globalmente `ng`: il comando `npm start` usa la CLI locale installata in `node_modules` dal progetto.

Comandi frequenti:

```bash
npm install
npm start
npm run build
```

- `npm install`: installa le dipendenze.
- `npm start`: esegue lo script `start` definito nel `package.json`.
- `npm run build`: esegue lo script `build` e genera gli artefatti di produzione.

## 3.3 Struttura delle cartelle del repository

```text
spring-course/
├── .vscode/                 configurazione dei task VS Code
├── config-env/              file ambiente del backend
├── docker-compose.yml       servizi Docker, incluso PostgreSQL
├── pom.xml                  progetto Maven Spring Boot
├── src/                     codice Java del backend
└── frontend/                applicazione Angular
    ├── angular.json         configurazione Angular CLI
    ├── package.json         dipendenze e comandi npm
    ├── proxy.conf.json      proxy delle API in sviluppo
    ├── tsconfig.json        configurazione TypeScript
    └── src/
        ├── index.html       pagina HTML iniziale
        ├── main.ts          punto di ingresso Angular
        ├── styles.css       stili globali
        └── app/
            ├── app.component.ts
            ├── app.routes.ts
            ├── core/
            └── features/
```

### Perché `core` e `features`?

- `core` contiene funzionalità trasversali, riutilizzate in più schermate: autenticazione, interceptor, guard, modelli e utilità.
- `features` contiene le funzionalità visibili all'utente: autenticazione (`auth`) e prodotti (`products`).

È una convenzione organizzativa, non un vincolo imposto dal linguaggio.

## 3.4 Il file `package.json`

Estratto reale:

```json
{
  "name": "spring-course-frontend",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "start": "ng serve --proxy-config proxy.conf.json",
    "start:open": "ng serve --proxy-config proxy.conf.json --open",
    "build": "ng build",
    "watch": "ng build --watch --configuration development"
  },
  "dependencies": {
    "@angular/common": "~21.2.0",
    "@angular/compiler": "~21.2.0",
    "@angular/core": "~21.2.0",
    "@angular/forms": "~21.2.0",
    "@angular/platform-browser": "~21.2.0",
    "@angular/router": "~21.2.0",
    "rxjs": "~7.8.2",
    "tslib": "^2.8.1"
  },
  "devDependencies": {
    "@angular/build": "~21.2.0",
    "@angular/cli": "~21.2.0",
    "@angular/compiler-cli": "~21.2.0",
    "typescript": "~5.9.3"
  }
}
```

### Campi principali

- `name`: nome del progetto npm.
- `version`: versione applicativa dichiarata.
- `private: true`: evita la pubblicazione accidentale del progetto come pacchetto npm.
- `scripts`: comandi che possiamo eseguire con `npm run ...`.
- `dependencies`: librerie necessarie all'applicazione.
- `devDependencies`: strumenti necessari soprattutto durante sviluppo e compilazione.

### Le librerie Angular utilizzate

| Dipendenza | Ruolo |
|---|---|
| `@angular/core` | Componenti, dependency injection, signals e funzioni principali |
| `@angular/common` | Funzionalità comuni e `HttpClient` |
| `@angular/compiler` | Compilazione dei template Angular |
| `@angular/forms` | Form template-driven e reactive |
| `@angular/platform-browser` | Avvio dell'applicazione nel browser |
| `@angular/router` | Navigazione tra pagine |
| `rxjs` | Gestione di flussi asincroni e Observable |
| `typescript` | Compilatore e strumenti TypeScript |
| `@angular/cli` | Comandi `ng serve`, `ng build` e altri |

### Il simbolo `~` nelle versioni

La versione `~21.2.0` consente aggiornamenti di patch all'interno della linea `21.2`, senza passare automaticamente a una nuova minor o major. La gestione delle versioni va sempre coordinata tra dipendenze Angular e CLI.

## 3.5 Il file `angular.json`

`angular.json` è la configurazione letta da Angular CLI. Nel progetto contiene:

- `sourceRoot: "src"`: sorgenti dell'applicazione;
- `prefix: "app"`: prefisso usato per i selector dei componenti;
- configurazione `build`: come compilare l'applicazione;
- configurazione `serve`: come avviare il server di sviluppo;
- elenco degli stili globali: `src/styles.css`;
- `proxyConfig`: file proxy usato dal server di sviluppo.

Il builder di build è `@angular/build:application`; il dev server utilizza `@angular/build:dev-server`.

La configurazione `development` disabilita alcune ottimizzazioni e abilita le source map, utili durante lo sviluppo. La configurazione `production` applica l'ottimizzazione e controlla i limiti dimensionali definiti nel file.

## 3.6 Il file `tsconfig.json`

TypeScript viene compilato prima di essere eseguito dal browser. `tsconfig.json` decide come avviene questa compilazione.

Nel progetto sono particolarmente importanti:

- `strict: true`: abilita controlli più rigorosi sui tipi;
- `noImplicitReturns: true`: segnala funzioni che non restituiscono un valore in tutti i percorsi previsti;
- `target: ES2022`: indica la versione JavaScript di destinazione;
- `moduleResolution: bundler`: risoluzione dei moduli adatta al sistema di build;
- `strictTemplates: true`: controlli rigorosi anche sui template Angular.

All'inizio alcuni errori di TypeScript possono sembrare severi, ma aiutano a trovare problemi prima di aprire il browser.

## 3.7 Il file `index.html`

```html
<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <title>Spring Course · Product Hub</title>
  <base href="/">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#101827">
  <meta name="description" content="Frontend Angular didattico per Spring Course">
</head>
<body>
  <app-root></app-root>
</body>
</html>
```

Questo è il documento HTML iniziale che il browser carica.

- `doctype`: indica HTML5.
- `lang="it"`: lingua principale della pagina.
- `meta charset`: codifica dei caratteri.
- `title`: testo mostrato nella scheda del browser.
- `base href="/"`: base usata per risolvere gli URL dell'applicazione.
- `viewport`: rende la pagina adattabile alla larghezza del dispositivo.
- `<app-root>`: elemento personalizzato che ospita la radice Angular.

`app-root` non è un tag HTML standard: corrisponde al selector del componente principale.

---

# Parte 4 — Il primo avvio: `main.ts` e `AppComponent`

## 4.1 Punto di ingresso: `main.ts`

Codice del progetto:

```typescript
import { bootstrapApplication } from '@angular/platform-browser';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { provideZonelessChangeDetection } from '@angular/core';
import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import { authInterceptor } from './app/core/interceptors/auth.interceptor';

bootstrapApplication(AppComponent, {
  providers: [
    provideZonelessChangeDetection(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor]))
  ]
}).catch((error: unknown) => console.error('Errore durante l’avvio di Angular:', error));
```

`main.ts` è il punto di partenza dell'applicazione.

### Lettura riga per riga

1. `bootstrapApplication`: avvia un'applicazione Angular standalone.
2. `provideHttpClient`: rende disponibile il client HTTP di Angular.
3. `withInterceptors`: registra gli interceptor che devono essere applicati alle richieste HTTP.
4. `provideRouter`: configura la navigazione usando l'array `routes`.
5. `provideZonelessChangeDetection`: dichiara esplicitamente la modalità di aggiornamento zoneless. In Angular 21 la modalità zoneless è già quella predefinita; qui il provider è mantenuto per rendere esplicita la scelta nel codice del laboratorio.
6. `AppComponent`: è il componente radice.
7. `providers`: contiene servizi e configurazioni disponibili attraverso la Dependency Injection.
8. `catch`: intercetta un errore che impedisce l'avvio e lo scrive nella console.

### Che cosa significa Dependency Injection?

La **Dependency Injection** (DI) è un meccanismo che permette a una classe di ricevere le dipendenze di cui ha bisogno, invece di crearle manualmente.

Nel backend Spring esiste un concetto molto simile: un controller riceve un service dal container Spring. In Angular un componente può ricevere `Router`, `HttpClient`, `FormBuilder` o un service attraverso l'injector Angular.

## 4.2 Il componente radice: `app.component.ts`

```typescript
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: '<router-outlet />'
})
export class AppComponent {}
```

Un **componente** è un blocco riutilizzabile dell'interfaccia. In genere contiene:

- una classe TypeScript, che gestisce i dati e i comportamenti;
- un template HTML, che definisce cosa mostrare;
- stili CSS, che definiscono l'aspetto.

Il decoratore `@Component` fornisce ad Angular i metadati del componente.

- `selector`: nome del tag con cui il componente può essere utilizzato. Qui è `app-root`.
- `standalone: true`: il componente è standalone e non deve essere dichiarato in un `NgModule`.
- `imports`: direttive, componenti, pipe o moduli utilizzati nel template.
- `template`: template HTML scritto direttamente nella proprietà.

`RouterOutlet` è un segnaposto. Angular lo sostituisce con il componente associato all'URL corrente.

## 4.3 Template inline e template esterno

Il login e la registrazione utilizzano `template: `...` (template inline: HTML scritto nel file TypeScript). Il catalogo utilizza invece:

```typescript
templateUrl: './products.component.html'
```

In questo caso il markup è in un file `.html` separato. Entrambi gli approcci sono validi:

- template inline: comodo per componenti piccoli;
- template esterno: più leggibile quando il markup diventa lungo.

---

# Parte 5 — Il sistema di componenti e il data binding

## 5.1 Che cos'è il data binding?

Il data binding collega la classe TypeScript al template HTML. Grazie a questo collegamento Angular può mostrare dati, reagire agli eventi e aggiornare gli elementi dell'interfaccia.

Nel progetto troviamo quattro forme molto importanti.

### 1. Interpolazione: `{{ ... }}`

```html
<h1>{{ product.name }}</h1>
```

Angular legge l'espressione e ne mostra il risultato come testo.

Nel catalogo:

```html
<strong>{{ products().length }}</strong>
```

La schermata mostra il numero di prodotti presenti nel signal `products`.

### 2. Property binding: `[ ... ]`

```html
<button [disabled]="saving()">Salva</button>
```

Il valore di una proprietà HTML viene controllato da un'espressione Angular. Se `saving()` vale `true`, il pulsante viene disabilitato.

Nel login:

```html
<button [disabled]="busy()">Accedi</button>
```

### 3. Event binding: `( ... )`

```html
<button (click)="logout()">Esci</button>
```

Quando si verifica l'evento `click`, Angular esegue il metodo `logout()` della classe.

Nel campo di ricerca:

```html
<input (input)="updateSearch($event)">
```

Ogni volta che cambia il testo digitato, viene chiamato `updateSearch`.

### 4. Two-way binding

La forma abbreviata tipica è `[(ngModel)]`, che combina property binding ed event binding. **Il progetto non utilizza `ngModel`**: i form sono realizzati con Reactive Forms, che hanno un modello esplicito nella classe TypeScript.

## 5.2 Rendering condizionale: `@if` e `@else`

Angular 21 usa la sintassi moderna di controllo del template:

```html
@if (loading()) {
  <p>Caricamento...</p>
} @else {
  <p>Catalogo pronto</p>
}
```

Il contenuto viene mostrato solo quando la condizione è vera. Nel catalogo il template gestisce tre casi:

1. `loading()` è true: mostra uno spinner;
2. non ci sono risultati: mostra lo stato vuoto;
3. ci sono risultati: mostra la griglia delle schede.

## 5.3 Cicli: `@for`

```html
@for (product of filteredProducts(); track product.id) {
  <article class="product-card">
    <h3>{{ product.name }}</h3>
  </article>
}
```

- `product of filteredProducts()`: itera sui prodotti filtrati.
- `track product.id`: fornisce una chiave stabile che permette ad Angular di riconoscere ogni prodotto tra un aggiornamento e l'altro.
- il contenuto del blocco viene ripetuto per ciascun elemento.

## 5.4 Eventi del template e `$event`

Un evento è un'azione che si verifica nell'interfaccia: click, input, submit e così via.

```html
<input (input)="updateSearch($event)">
```

`$event` rappresenta l'evento originale del browser. Il metodo TypeScript può leggerne il target:

```typescript
updateSearch(event: Event): void {
  this.search.set((event.target as HTMLInputElement).value);
}
```

`event.target` è l'elemento che ha generato l'evento. `as HTMLInputElement` dice a TypeScript che in questo punto ci aspettiamo un input HTML e quindi possiamo leggere la proprietà `value`.

---

# Parte 6 — Lo stato dell'interfaccia: Signals e computed

## 6.1 Perché serve uno stato?

Una schermata deve ricordare informazioni che possono cambiare:

- quali prodotti sono stati caricati;
- quale testo è presente nella ricerca;
- se il caricamento è in corso;
- se una finestra di modifica è aperta;
- se è in corso un salvataggio;
- quale errore deve essere mostrato.

Queste informazioni costituiscono lo **stato** dell'interfaccia.

## 6.2 Signal

Un signal è un contenitore reattivo di un valore. Se il valore cambia, Angular può aggiornare i template che lo leggono.

```typescript
import { signal } from '@angular/core';

readonly loading = signal(true);

// Leggere il valore
console.log(this.loading());

// Aggiornare il valore
this.loading.set(false);
```

La sintassi è diversa da una normale proprietà:

- per leggere si invoca `loading()`;
- per sostituire il valore si usa `loading.set(...)`.

Nel progetto:

```typescript
readonly products = signal<Product[]>([]);
readonly search = signal('');
readonly loading = signal(true);
readonly saving = signal(false);
readonly dialogOpen = signal(false);
readonly editingProduct = signal<Product | null>(null);
readonly error = signal<string | null>(null);
readonly notice = signal<string | null>(null);
```

Ogni signal rappresenta un'informazione usata dalla pagina prodotti.

## 6.3 `computed`

Un valore computed viene derivato da altri signal. Non è necessario aggiornarlo manualmente ogni volta che cambiano i valori sorgente.

```typescript
readonly categoryCount = computed(() =>
  new Set(this.products().map(product => product.category)).size
);
```

Quando cambia `products`, Angular ricalcola il numero di categorie uniche.

Nel progetto sono presenti tre computed principali:

### Prodotti filtrati

```typescript
readonly filteredProducts = computed(() => {
  const term = this.search().trim().toLocaleLowerCase();
  if (!term) return this.products();

  return this.products().filter(product =>
    [product.name, product.category, product.brand ?? '', product.description ?? '']
      .some(value => value.toLocaleLowerCase().includes(term))
  );
});
```

Passaggi:

1. legge il testo `search()`;
2. elimina gli spazi iniziali e finali con `trim()`;
3. converte il testo in minuscolo;
4. se la ricerca è vuota restituisce tutti i prodotti;
5. altrimenti mantiene i prodotti per cui almeno uno tra nome, categoria, brand e descrizione contiene il termine cercato.

Il metodo `some` restituisce `true` non appena almeno un elemento dell'array rispetta la condizione.

### Numero di categorie

```typescript
readonly categoryCount = computed(() =>
  new Set(this.products().map(product => product.category)).size
);
```

`map` crea l'elenco delle categorie, `Set` elimina i duplicati e `size` restituisce quanti valori unici rimangono.

### Valore totale del catalogo

```typescript
readonly totalValue = computed(() =>
  this.products().reduce((total, product) => total + Number(product.price), 0)
);
```

`reduce` parte da `0` e somma i prezzi di tutti i prodotti.

**Attenzione al significato:** il valore mostrato è la somma dei prezzi unitari di tutti i prodotti registrati, non una quantità di magazzino moltiplicata per un prezzo. Nel modello di questo laboratorio non è presente una proprietà quantità.

---

# Parte 7 — Navigazione: Angular Router

## 7.1 Perché serve il routing?

Un'applicazione web può avere più schermate. Il routing associa un URL a un componente.

Nel progetto:

| URL | Componente | Scopo |
|---|---|---|
| `/login` | `LoginComponent` | Login |
| `/register` | `RegisterComponent` | Registrazione |
| `/products` | `ProductsComponent` | Catalogo protetto |
| `/` | redirect a `/products` | Pagina iniziale |
| qualsiasi URL sconosciuto | redirect a `/products` | Fallback |

## 7.2 Il file `app.routes.ts`

```typescript
import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { LoginComponent } from './features/auth/login.component';
import { RegisterComponent } from './features/auth/register.component';
import { ProductsComponent } from './features/products/products.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'products', component: ProductsComponent, canActivate: [authGuard] },
  { path: '', pathMatch: 'full', redirectTo: 'products' },
  { path: '**', redirectTo: 'products' }
];
```

Spiegazione:

- `Routes` è il tipo TypeScript dell'elenco di rotte.
- `path` indica il segmento di URL.
- `component` indica quale componente caricare.
- `canActivate` associa una guard che deve autorizzare la navigazione.
- `pathMatch: 'full'` richiede che il percorso vuoto corrisponda esattamente all'URL `/`.
- `redirectTo` indica la destinazione del redirect.
- `**` è il percorso jolly, usato quando nessuna rotta precedente corrisponde.

L'ordine è significativo: prima si dichiarano le rotte specifiche e alla fine il fallback.

## 7.3 `RouterOutlet` e `RouterLink`

`RouterOutlet` è il punto dove Angular inserisce la schermata scelta dal router.

`RouterLink` permette di navigare tra rotte Angular senza dover scrivere manualmente tutta la gestione della navigazione:

```html
<a routerLink="/register">Registrati</a>
```

Per poter utilizzare `RouterLink`, il componente standalone deve inserirlo negli `imports` del decoratore `@Component`.

Nel template prodotti sono presenti anche due normali collegamenti HTML con `href="/products"`: funzionano, ma possono causare un ricaricamento completo della pagina. Per una navigazione interna Angular è generalmente preferibile `RouterLink`.

---

# Parte 8 — Forms: raccogliere e validare i dati

## 8.1 Che cos'è un form?

Un form è un insieme di campi con cui l'utente inserisce dati: username, password, nome prodotto, prezzo e così via.

HTML mette a disposizione elementi come:

```html
<input type="text">
<input type="password">
<input type="number">
<textarea></textarea>
<button type="submit">Invia</button>
```

Angular può collegare questi campi a un modello TypeScript e controllarne lo stato.

## 8.2 Reactive Forms

Il progetto usa **Reactive Forms**. Il form viene costruito nel componente TypeScript, mentre il template collega gli input ai controlli.

Per utilizzare Reactive Forms occorre importare `ReactiveFormsModule` nel componente standalone:

```typescript
@Component({
  standalone: true,
  imports: [ReactiveFormsModule]
})
```

## 8.3 FormBuilder e FormControl

`FormBuilder` è un servizio Angular che semplifica la costruzione dei form.

Esempio del form prodotto:

```typescript
readonly form = this.fb.nonNullable.group({
  name: ['', [Validators.required, Validators.maxLength(120)]],
  description: [''],
  price: [0.01, [Validators.required, Validators.min(0.01)]],
  category: ['', [Validators.required, Validators.maxLength(80)]],
  brand: ['']
});
```

Ogni proprietà rappresenta un controllo del form:

- il primo valore è il valore iniziale;
- il secondo elemento (se presente) contiene i validator;
- `nonNullable` crea controlli che non accettano `null` come valore.

Esempio:

```typescript
name: ['', [Validators.required, Validators.maxLength(120)]]
```

Il campo `name` parte vuoto, è obbligatorio e non può superare 120 caratteri.

### Validator usati nel progetto

| Validator | Significato |
|---|---|
| `Validators.required` | Il valore deve essere presente |
| `Validators.minLength(3)` | Lunghezza minima di 3 caratteri |
| `Validators.maxLength(120)` | Lunghezza massima di 120 caratteri |
| `Validators.min(0.01)` | Numero minimo 0.01 |

## 8.4 Collegare il form al template

```html
<form [formGroup]="form" (ngSubmit)="saveProduct()" novalidate>
  <input formControlName="name">
  <input type="number" formControlName="price">
  <input formControlName="category">
  <button type="submit">Salva</button>
</form>
```

- `[formGroup]="form"`: collega il tag `<form>` al modello creato in TypeScript.
- `formControlName="name"`: collega l'input al controllo `name`.
- `(ngSubmit)="saveProduct()"`: chiama il metodo quando l'utente invia il form.
- `novalidate`: disabilita la validazione automatica del browser per lasciare ad Angular la gestione dei messaggi.

## 8.5 Stato di un controllo

I controlli espongono proprietà utili:

- `valid`: i validator sono soddisfatti;
- `invalid`: almeno un validator non è soddisfatto;
- `touched`: l'utente ha interagito con il campo e lo ha lasciato;
- `dirty`: il valore è stato modificato;
- `errors`: descrive quali validator non sono stati superati.

Esempio:

```html
@if (form.controls.username.touched && form.controls.username.invalid) {
  <small>Inserisci lo username.</small>
}
```

Il messaggio compare solo se l'utente ha già visitato il campo e il valore non è valido. Questo evita di mostrare tutti gli errori appena si apre la pagina.

## 8.6 Validazione nel backend

La validazione frontend aiuta l'utente, ma può essere aggirata: chiunque può modificare il JavaScript o inviare una richiesta HTTP senza utilizzare la pagina Angular.

Il backend contiene quindi le proprie regole:

```java
public record ProductRequest(
    @NotBlank String name,
    String description,
    @NotNull @DecimalMin("0.01") BigDecimal price,
    @NotBlank String category,
    String brand
) {}
```

La regola definitiva è quella applicata da Spring Boot. La validazione Angular non sostituisce `@Valid`, `@NotBlank`, `@NotNull` e `@DecimalMin` sul backend.

## 8.7 Lettura dei form del progetto

### Login

```typescript
readonly form = this.fb.nonNullable.group({
  username: ['', [Validators.required]],
  password: ['', [Validators.required]]
});
```

Entrambi i campi sono obbligatori. Il form non applica controlli di lunghezza perché il backend richiede per il login che username e password non siano vuoti.

### Registrazione

```typescript
readonly form = this.fb.nonNullable.group({
  username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
  password: ['', [Validators.required, Validators.minLength(8)]],
  confirmPassword: ['', [Validators.required]]
});
```

La conferma password esiste solo nel frontend. Non deve essere inviata al backend: il componente estrae soltanto `username` e `password`.

---

# Parte 9 — Chiamare il backend: HTTP, REST e JSON

## 9.1 Che cos'è HTTP?

HTTP è il protocollo utilizzato dal browser per comunicare con un server.

Una richiesta contiene, tra le altre informazioni:

- metodo HTTP;
- URL;
- header;
- eventuale body.

Il server risponde con:

- codice di stato;
- header;
- eventuale body.

## 9.2 Metodi HTTP principali

| Metodo | Uso tipico | Nel progetto |
|---|---|---|
| GET | Leggere dati | Elencare o leggere prodotti |
| POST | Creare una risorsa o inviare dati | Registrare utente, login, creare prodotto |
| PUT | Sostituire/aggiornare una risorsa | Aggiornare un prodotto |
| DELETE | Eliminare una risorsa | Eliminare prodotto |

## 9.3 Codici di stato utili

| Codice | Significato | Esempio |
|---|---|---|
| 200 | OK | Login o lettura riuscita |
| 201 | Created | Registrazione o creazione prodotto riuscita |
| 204 | No Content | Eliminazione riuscita, senza body |
| 400 | Bad Request | Dati non validi |
| 401 | Unauthorized | Token assente/non valido o credenziali errate |
| 403 | Forbidden | Utente autenticato ma senza permessi |
| 404 | Not Found | Prodotto non esistente o URL errato |
| 500 | Internal Server Error | Errore applicativo lato server |

## 9.4 Che cos'è JSON?

JSON è un formato testuale per rappresentare oggetti e array.

Request di esempio per creare un prodotto:

```json
{
  "name": "Mechanical Keyboard",
  "description": "Tastiera meccanica compatta",
  "price": 89.90,
  "category": "Periferiche",
  "brand": "Keychron"
}
```

Spring Boot riceve questo JSON e lo converte in un oggetto `ProductRequest`. Angular riceve la risposta JSON e la interpreta come `Product` secondo i tipi dichiarati in TypeScript.

## 9.5 Contratto API del laboratorio

| Metodo | Endpoint | Richiede JWT | Funzione |
|---|---|---:|---|
| POST | `/api/auth/register` | No | Crea un utente con ruolo USER |
| POST | `/api/auth/login` | No | Restituisce un access token |
| GET | `/api/products` | Sì | Elenca i prodotti |
| GET | `/api/products/{id}` | Sì | Legge un prodotto |
| POST | `/api/products` | Sì | Crea un prodotto |
| PUT | `/api/products/{id}` | Sì | Aggiorna un prodotto |
| DELETE | `/api/products/{id}` | Sì | Elimina un prodotto |

Il frontend usa l'API relazionale `/api/products`, non l'API MongoDB `/api/catalog/products`. L'endpoint asincrono `/api/products/{id}/async` è presente nel backend ma non viene utilizzato dall'interfaccia di questa lezione.

---

# Parte 10 — I modelli TypeScript: `models/`

## 10.1 Perché definire un modello?

Il modello dice al codice Angular quali campi aspettarsi. Permette all'editor di suggerire proprietà e al compilatore di segnalare errori di tipo.

Un modello non invia automaticamente una richiesta e non crea una tabella: descrive soltanto la struttura dei dati dal punto di vista TypeScript.

## 10.2 `product.models.ts`

```typescript
export interface Product {
  id: number;
  name: string;
  description: string | null;
  price: number;
  category: string;
  brand: string | null;
}

export interface ProductRequest {
  name: string;
  description: string;
  price: number;
  category: string;
  brand: string;
}
```

Differenze:

- `Product` rappresenta il prodotto ricevuto dal backend: contiene anche `id`.
- `ProductRequest` rappresenta i dati inviati per creare o aggiornare: non contiene `id`, perché nell'API l'identificativo è nel percorso URL.
- `description` e `brand` in `Product` possono essere `null`, coerentemente con la risposta Java.
- In `ProductRequest` Angular invia stringhe; le stringhe vuote vengono gestite dal backend secondo il contratto applicativo.

## 10.3 `auth.models.ts`

```typescript
export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  password: string;
}

export interface TokenResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
}

export interface UserResponse {
  username: string;
  role: string;
}
```

Queste interfacce riproducono il contratto degli endpoint di autenticazione.

- `LoginRequest`: credenziali inviate al login.
- `RegisterRequest`: credenziali inviate alla registrazione.
- `TokenResponse`: risposta del login, contiene token, tipo e durata in secondi.
- `UserResponse`: risposta della registrazione, contiene username e ruolo assegnato.

---

# Parte 11 — I Service Angular

## 11.1 Perché esistono i service?

Un componente dovrebbe concentrarsi sulla schermata e sulle interazioni. Se ogni componente contenesse anche tutti gli URL e le chiamate HTTP, la logica sarebbe duplicata e più difficile da mantenere.

Un **service** è una classe che incapsula una responsabilità riutilizzabile. In questo progetto i service si occupano di parlare con le API e di gestire la sessione utente.

## 11.2 `@Injectable` e `providedIn: 'root'`

```typescript
@Injectable({ providedIn: 'root' })
export class ProductService { ... }
```

`@Injectable` dichiara che la classe può essere gestita dal sistema di Dependency Injection. `providedIn: 'root'` registra una singola istanza condivisa a livello dell'applicazione, creata quando serve.

## 11.3 `ProductService`

Codice del progetto:

```typescript
@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly endpoint = '/api/products';

  constructor(private readonly http: HttpClient) {}

  findAll(): Observable<Product[]> {
    return this.http.get<Product[]>(this.endpoint);
  }

  findById(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.endpoint}/${id}`);
  }

  create(request: ProductRequest): Observable<Product> {
    return this.http.post<Product>(this.endpoint, request);
  }

  update(id: number, request: ProductRequest): Observable<Product> {
    return this.http.put<Product>(`${this.endpoint}/${id}`, request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.endpoint}/${id}`);
  }
}
```

### Spiegazione

- `HttpClient` è il servizio Angular per effettuare richieste HTTP.
- Il costruttore riceve `HttpClient` tramite DI.
- `endpoint` centralizza il percorso base dell'API.
- `findAll()` esegue una GET e si aspetta un array di prodotti.
- `findById(id)` aggiunge l'identificativo al percorso.
- `create(request)` invia il JSON con POST.
- `update(id, request)` invia il JSON con PUT.
- `delete(id)` esegue DELETE e si aspetta una risposta senza contenuto (`void`).

La sintassi `this.http.get<Product[]>()` fornisce a TypeScript il tipo atteso della risposta. Non è una validazione del JSON a runtime: è una dichiarazione di tipo per il compilatore e l'editor.

## 11.4 Che cos'è un Observable?

Le richieste HTTP possono impiegare tempo. Non è corretto bloccare il browser in attesa della risposta. Angular utilizza gli **Observable** di RxJS per rappresentare operazioni asincrone e flussi di valori.

```typescript
const response$ = this.http.get<Product[]>('/api/products');

response$.subscribe({
  next: products => console.log(products),
  error: error => console.error(error)
});
```

`response$` è una convenzione di nome: il simbolo `$` alla fine indica spesso una variabile che contiene un Observable.

- `subscribe` attiva la richiesta HTTP.
- `next` viene eseguito quando arriva la risposta con successo.
- `error` viene eseguito se la richiesta fallisce.
- per una normale chiamata HTTP Angular emette una risposta e poi completa l'Observable.

### Un paragone con Java

Non è corretto considerare `Observable` come un semplice `CompletableFuture`: entrambi trattano operazioni asincrone, ma hanno modelli e funzionalità differenti. Per questa lezione è sufficiente ricordare che la risposta non è immediata e che il codice da eseguire al suo arrivo viene inserito in `subscribe`.

## 11.5 `AuthService`

Il service di autenticazione ha responsabilità maggiori:

- chiamare login e registrazione;
- salvare il JWT dopo il login;
- leggere il token dalla sessione del browser;
- verificare localmente se la data di scadenza è passata;
- esporre username e ruoli per la UI;
- cancellare la sessione al logout.

Il codice utilizza `signal` e `computed` per rappresentare lo stato di autenticazione.

```typescript
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly storageKey = 'spring-course.access-token';
  private readonly tokenState = signal<string | null>(this.readStoredToken());

  readonly isAuthenticated = computed(() => this.isTokenValid(this.tokenState()));
  readonly username = computed(() => this.decodePayload(this.tokenState())?.sub ?? null);
  readonly roles = computed(() => this.decodePayload(this.tokenState())?.roles ?? []);

  constructor(private readonly http: HttpClient) {}

  login(request: LoginRequest): Observable<TokenResponse> {
    return this.http.post<TokenResponse>('/api/auth/login', request).pipe(
      tap(response => this.saveToken(response.accessToken))
    );
  }

  register(request: RegisterRequest): Observable<UserResponse> {
    return this.http.post<UserResponse>('/api/auth/register', request);
  }

  getAccessToken(): string | null {
    const token = this.tokenState();
    if (!this.isTokenValid(token)) {
      this.clearSession();
      return null;
    }
    return token;
  }

  logout(): void {
    this.clearSession();
  }

  // Altri metodi privati spiegati nel paragrafo seguente...
}
```

### `signal` e `computed` nella sessione

- `tokenState` conserva il token corrente oppure `null`.
- `isAuthenticated` calcola se il token è ancora valido.
- `username` legge il claim `sub` dal payload JWT.
- `roles` legge il claim `roles`.

`computed` non decodifica il token in anticipo e non salva un valore separato: lo ricava dallo stato del token.

### Login e `tap`

```typescript
login(request: LoginRequest): Observable<TokenResponse> {
  return this.http.post<TokenResponse>('/api/auth/login', request).pipe(
    tap(response => this.saveToken(response.accessToken))
  );
}
```

- `post<TokenResponse>` invia le credenziali e dichiara il tipo della risposta.
- `pipe` permette di applicare operatori RxJS all'Observable.
- `tap` esegue un'azione collaterale senza sostituire la risposta: quando arriva il token, lo salva.

Il componente continua a ricevere la `TokenResponse` e può navigare alla pagina prodotti.

### Registrazione

```typescript
register(request: RegisterRequest): Observable<UserResponse> {
  return this.http.post<UserResponse>('/api/auth/register', request);
}
```

La registrazione non salva un token perché il backend restituisce un `UserResponse`, non esegue automaticamente il login. Dopo il messaggio di conferma l'utente viene portato alla pagina di login.

### Lettura del token

```typescript
getAccessToken(): string | null {
  const token = this.tokenState();
  if (!this.isTokenValid(token)) {
    this.clearSession();
    return null;
  }
  return token;
}
```

Il metodo restituisce il token solo se è presente e non risulta scaduto. Se non è valido, elimina la sessione locale.

### Salvataggio e cancellazione

```typescript
private saveToken(token: string): void {
  sessionStorage.setItem(this.storageKey, token);
  this.tokenState.set(token);
}

private clearSession(): void {
  sessionStorage.removeItem(this.storageKey);
  this.tokenState.set(null);
}
```

`sessionStorage` è una memoria del browser associata alla scheda/sessione. Il token resta disponibile durante la sessione e viene rimosso quando la scheda/sessione termina. `setItem` salva, `getItem` legge, `removeItem` elimina.

### Lettura al riavvio dell'applicazione

```typescript
private readStoredToken(): string | null {
  return sessionStorage.getItem(this.storageKey);
}
```

Quando Angular crea `AuthService`, il signal iniziale viene popolato con il token eventualmente già salvato.

### Controllo scadenza

```typescript
private isTokenValid(token: string | null): boolean {
  if (!token) return false;
  const payload = this.decodePayload(token);
  return typeof payload?.exp === 'number' && payload.exp * 1000 > Date.now();
}
```

Il claim JWT `exp` rappresenta la scadenza come timestamp Unix in secondi. JavaScript lavora con `Date.now()` in millisecondi: per questo il codice moltiplica `exp` per `1000`.

Il controllo evita di usare localmente un token chiaramente scaduto. **Non verifica la firma del JWT**. La firma viene verificata dal backend Spring Security.

### Decodifica del payload

```typescript
private decodePayload(token: string | null): JwtPayload | null {
  if (!token) return null;
  try {
    const encodedPayload = token.split('.')[1];
    if (!encodedPayload) return null;
    const base64 = encodedPayload.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
    return JSON.parse(decoded) as JwtPayload;
  } catch {
    return null;
  }
}
```

Un JWT standard è composto da tre parti separate da punti:

```text
header.payload.signature
```

Il codice:

1. divide il token sul carattere `.`;
2. prende la seconda parte, cioè il payload;
3. converte i caratteri Base64 URL-safe (`-`, `_`) nella forma Base64 ordinaria;
4. aggiunge il padding necessario;
5. decodifica il Base64 con `atob`;
6. interpreta il testo JSON con `JSON.parse`;
7. restituisce `null` se il token non può essere interpretato.

Il tipo locale del payload è:

```typescript
interface JwtPayload {
  sub?: string;
  exp?: number;
  roles?: string[];
}
```

Il `?` indica che la proprietà è opzionale.

---

# Parte 12 — Autenticazione JWT: come collaborano Angular e Spring Security

## 12.1 Che cos'è un token?

Dopo un login corretto, il backend restituisce un token che il frontend presenta nelle successive richieste protette.

Esempio semplificato di risposta:

```json
{
  "accessToken": "eyJ...",
  "tokenType": "Bearer",
  "expiresIn": 900
}
```

`expiresIn: 900` indica 900 secondi, cioè 15 minuti.

## 12.2 Il flusso di autenticazione

```text
1. Utente inserisce username e password
                 |
                 v
2. Angular POST /api/auth/login
                 |
                 v
3. Spring Boot verifica le credenziali
                 |
                 v
4. Spring Boot restituisce accessToken
                 |
                 v
5. AuthService salva il token in sessionStorage
                 |
                 v
6. L'utente apre /products
                 |
                 v
7. AuthGuard controlla il token lato browser
                 |
                 v
8. ProductService chiama GET /api/products
                 |
                 v
9. AuthInterceptor aggiunge Authorization: Bearer ...
                 |
                 v
10. Spring Security verifica il token e autorizza la richiesta
```

## 12.3 Header Authorization

Le richieste protette devono contenere un header simile a:

```http
Authorization: Bearer eyJhbGciOiJIUzI1NiJ9...
```

- `Authorization` è il nome dell'header HTTP.
- `Bearer` indica il tipo di credenziale.
- la parte successiva è il token.

Non bisogna aggiungere l'header manualmente in ogni componente: per questo è stato creato un interceptor.

## 12.4 `auth.interceptor.ts`

Codice del progetto:

```typescript
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.getAccessToken();

  const authenticatedRequest = token && request.url.startsWith('/api/')
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;

  return next(authenticatedRequest).pipe(
    catchError((error: unknown) => {
      const isLoginRequest = request.url.endsWith('/api/auth/login');
      if (error instanceof HttpErrorResponse && error.status === 401 && !isLoginRequest) {
        auth.logout();
        void router.navigate(['/login'], { queryParams: { expired: 'true' } });
      }
      return throwError(() => error);
    })
  );
};
```

### Che cos'è un interceptor?

È un componente della catena HTTP che può osservare o modificare le richieste prima che partano e le risposte/ gli errori quando tornano.

### Lettura del codice

1. `HttpInterceptorFn`: tipo di interceptor funzionale.
2. `inject(AuthService)`: recupera il service di autenticazione dal container Angular.
3. `inject(Router)`: recupera il router per poter navigare.
4. `auth.getAccessToken()`: legge il token se valido.
5. La condizione verifica che il token esista e che l'URL inizi con `/api/`.
6. `request.clone(...)`: crea una nuova richiesta con l'header Authorization. Le richieste HTTP sono immutabili: non vengono modificate direttamente.
7. `next(authenticatedRequest)`: passa la richiesta all'interceptor successivo o al trasporto HTTP.
8. `catchError`: intercetta gli errori.
9. Se arriva un 401 da una richiesta diversa dal login, elimina la sessione e reindirizza al login con `expired=true`.
10. `throwError`: propaga l'errore al chiamante, che può mostrare il proprio messaggio.

Il login è escluso dal redirect automatico: se username o password sono sbagliati, la pagina login deve poter mostrare il messaggio di errore senza avviare un nuovo redirect.

## 12.5 `auth.guard.ts`

```typescript
export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  return authService.getAccessToken()
    ? true
    : router.createUrlTree(['/login']);
};
```

Una **guard** decide se Angular può attivare una rotta.

- Se il token è valido, restituisce `true`.
- Altrimenti restituisce un `UrlTree` che porta a `/login`.

La guard migliora il comportamento della UI, ma **non costituisce una protezione di sicurezza del backend**. Un utente può modificare o aggirare il codice JavaScript. L'accesso alle API deve essere sempre verificato da Spring Security.

## 12.6 Dove verifica davvero il JWT Spring Boot?

Il backend configura un Resource Server JWT. La configurazione di sicurezza consente senza token login e registrazione, ma richiede autenticazione per le altre API.

Nel `SecurityConfig` si trova la regola:

```java
.requestMatchers("/api/auth/register", "/api/auth/login").permitAll()
.anyRequest().authenticated()
```

Il login e la registrazione sono pubblici. Tutte le altre richieste devono essere autenticate.

Il token viene creato da `TokenService`. Il backend inserisce tra i claim:

- `sub`: username;
- `exp`: scadenza;
- `roles`: ruoli/authorities.

La scadenza configurata dal progetto è 900 secondi. La validità crittografica e le autorizzazioni vengono controllate da Spring Security, non da Angular.

## 12.7 Nota di sicurezza su `sessionStorage`

Il progetto usa `sessionStorage` perché è semplice da osservare e comprendere durante una lezione. Il contenuto è accessibile al JavaScript della pagina: in presenza di una vulnerabilità XSS un token potrebbe essere letto da uno script malevolo.

Questa soluzione va considerata didattica. In un'applicazione reale la scelta di conservazione dei token richiede un'analisi di sicurezza. Si possono valutare, a seconda dell'architettura, pattern BFF e cookie `HttpOnly`, `Secure`, `SameSite`, oltre alla gestione del rinnovo e della revoca.

Il progetto non implementa refresh token.

---

# Parte 13 — CORS e proxy: perché il browser può bloccare una richiesta?

## 13.1 Che cos'è un'origine?

Un'origine è composta da:

- protocollo;
- host;
- porta.

Queste due URL hanno origini diverse:

```text
http://localhost:4200
http://localhost:8080
```

Anche se entrambe utilizzano `localhost`, la porta è differente.

## 13.2 Same-Origin Policy e CORS

Per motivi di sicurezza il browser applica la Same-Origin Policy. Una pagina non può chiamare liberamente qualsiasi server di un'altra origine.

**CORS** (Cross-Origin Resource Sharing) è un meccanismo HTTP con cui il server dichiara quali origini possono effettuare richieste browser verso le sue risorse.

Nel backend il progetto ha una configurazione CORS in `SecurityConfig`:

- origine consentita predefinita: `http://localhost:4200`;
- metodi: GET, POST, PUT, DELETE e OPTIONS;
- header consentiti: Authorization e Content-Type;
- credenziali cookie non abilitate (`allowCredentials(false)`).

L'origine può essere configurata con la variabile `APP_CORS_ALLOWED_ORIGINS`.

## 13.3 Il proxy Angular di sviluppo

Il progetto contiene `frontend/proxy.conf.json`:

```json
{
  "/api": {
    "target": "http://localhost:8080",
    "secure": false,
    "changeOrigin": true
  }
}
```

Questo file indica al server di sviluppo Angular che le richieste che iniziano con `/api` devono essere inoltrate a `http://localhost:8080`.

Quando `ProductService` scrive:

```typescript
this.http.get<Product[]>('/api/products');
```

non inserisce l'host `localhost:8080`. Il browser contatta il dev server Angular e quest'ultimo inoltra la richiesta al backend.

### Che cosa significano le proprietà?

- `"/api"`: prefisso delle richieste da inoltrare;
- `target`: server a cui inoltrarle;
- `secure: false`: non richiede la verifica di un certificato TLS per il target, che qui è HTTP locale;
- `changeOrigin: true`: modifica l'header host/origin inoltrato secondo il comportamento del proxy.

Il proxy è uno strumento del server di sviluppo. Non viene automaticamente utilizzato quando si distribuisce la build statica in produzione. In produzione si configura normalmente un reverse proxy/web server oppure CORS sul backend con le origini reali.

## 13.4 CORS e proxy sono la stessa cosa?

No.

- CORS è una regola di sicurezza applicata dal browser in base alle risposte del server.
- Il proxy inoltra le richieste dal server di sviluppo verso il backend.

Nel laboratorio sono presenti entrambi: il proxy semplifica lo sviluppo locale, mentre il backend mantiene una configurazione CORS esplicita per l'origine Angular.

---

# Parte 14 — Gestione degli errori HTTP

## 14.1 Perché serve una funzione comune?

Le API possono fallire per molte ragioni: backend spento, credenziali errate, token scaduto, permessi insufficienti o risorsa non esistente.

Senza una funzione comune ogni componente dovrebbe interpretare gli errori da solo. Il progetto centralizza la trasformazione in messaggi comprensibili in `http-error.ts`.

## 14.2 `http-error.ts`

```typescript
export function toUiError(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse) {
    const body = error.error as {
      detail?: string;
      message?: string;
      title?: string;
    } | null;

    if (typeof body?.detail === 'string') return body.detail;
    if (typeof body?.message === 'string') return body.message;
    if (typeof body?.title === 'string') return body.title;

    if (error.status === 0) {
      return 'Backend non raggiungibile. Verifica che Spring Boot sia avviato su localhost:8080.';
    }
    if (error.status === 401) return 'Sessione non valida o scaduta. Effettua nuovamente il login.';
    if (error.status === 403) return 'Non hai i permessi necessari per eseguire questa operazione.';
    if (error.status === 404) return 'La risorsa richiesta non è stata trovata.';
  }
  return fallback;
}
```

### Concetti TypeScript presenti

- `unknown`: il valore può avere un tipo qualsiasi; prima di utilizzarlo occorre controllarlo.
- `instanceof HttpErrorResponse`: verifica se l'errore è un errore HTTP Angular.
- `as {...} | null`: indica a TypeScript la forma che ci aspettiamo per il body, senza validarlo a runtime.
- `typeof`: controlla il tipo effettivo del valore.
- `return`: restituisce il primo messaggio adatto trovato.

### Significato di `status === 0`

Per Angular, status `0` spesso indica un errore di rete o che la risposta non è stata disponibile: backend non attivo, connessione rifiutata, problema di rete o blocco browser. Non significa che il backend abbia restituito davvero un HTTP 0.

---

# Parte 15 — Le schermate di autenticazione

## 15.1 Il componente login

File: `features/auth/login.component.ts`.

È un componente standalone che contiene la pagina di accesso.

Import principali:

```typescript
import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
```

- `Component`: decoratore del componente;
- `inject`: recupera una dipendenza dal container Angular;
- `signal`: gestisce valori reattivi;
- `ReactiveFormsModule`, `FormBuilder`, `Validators`: gestiscono il form;
- `Router`: consente navigazione programmatica;
- `RouterLink`: consente navigazione da template;
- `ActivatedRoute`: legge informazioni della rotta corrente, come i query parameter.

Nel `@Component` il componente dichiara `standalone: true` e importa `ReactiveFormsModule` e `RouterLink`, perché il template li utilizza.

## 15.2 `inject()`

Nel progetto le dipendenze sono dichiarate così:

```typescript
private readonly fb = inject(FormBuilder);
private readonly auth = inject(AuthService);
private readonly router = inject(Router);
private readonly route = inject(ActivatedRoute);
```

`inject(Type)` chiede ad Angular un'istanza del tipo indicato. È un'alternativa moderna all'iniezione tramite parametro del costruttore.

- `fb`: costruisce il form;
- `auth`: effettua login;
- `router`: cambia pagina;
- `route`: legge i query parameter.

## 15.3 Stato della pagina login

```typescript
readonly busy = signal(false);
readonly error = signal<string | null>(null);
readonly expired = signal(
  this.route.snapshot.queryParamMap.get('expired') === 'true'
);
```

- `busy`: indica che la richiesta di login è in corso;
- `error`: contiene un eventuale messaggio di errore;
- `expired`: diventa true quando l'URL contiene `?expired=true`.

Nel template, `@if (expired())` mostra il messaggio di sessione scaduta.

## 15.4 Metodo `submit()` del login

```typescript
submit(): void {
  if (this.form.invalid) {
    this.form.markAllAsTouched();
    return;
  }

  this.busy.set(true);
  this.error.set(null);
  this.auth.login(this.form.getRawValue()).subscribe({
    next: () => this.router.navigateByUrl('/products'),
    error: error => {
      this.error.set(toUiError(error, 'Accesso non riuscito. Controlla le credenziali.'));
      this.busy.set(false);
    }
  });
}
```

Flusso:

1. controlla il form;
2. se non è valido, marca tutti i campi come toccati e termina;
3. imposta `busy` a true;
4. cancella il vecchio messaggio di errore;
5. chiama `AuthService.login` passando i valori del form;
6. se la richiesta riesce, naviga a `/products`;
7. se fallisce, traduce l'errore in messaggio e riabilita il pulsante.

`getRawValue()` restituisce i valori dei controlli del form.

## 15.5 Registrazione

File: `features/auth/register.component.ts`.

La pagina crea tre campi:

- username;
- password;
- conferma password.

Il form ha questi validator:

```typescript
readonly form = this.fb.nonNullable.group({
  username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
  password: ['', [Validators.required, Validators.minLength(8)]],
  confirmPassword: ['', [Validators.required]]
});
```

La conferma password è una regola controllata nel metodo `submit()`, non è un campo richiesto dal DTO Java.

### Metodo `submit()` registrazione

```typescript
submit(): void {
  this.error.set(null);
  this.success.set(null);

  if (this.form.invalid ||
      this.form.controls.password.value !== this.form.controls.confirmPassword.value) {
    this.form.markAllAsTouched();
    if (this.form.controls.password.value !== this.form.controls.confirmPassword.value) {
      this.error.set('Le password inserite non coincidono.');
    }
    return;
  }

  const { username, password } = this.form.getRawValue();
  this.busy.set(true);
  this.auth.register({ username, password }).subscribe({
    next: () => {
      this.success.set('Account creato correttamente. Ora puoi effettuare il login.');
      this.busy.set(false);
      setTimeout(() => this.router.navigate(['/login'], { queryParams: { username } }), 900);
    },
    error: error => {
      this.error.set(toUiError(error, 'Registrazione non riuscita.'));
      this.busy.set(false);
    }
  });
}
```

Punti da osservare:

1. rimuove i messaggi precedenti;
2. controlla la validità dei campi;
3. confronta password e conferma password;
4. estrae soltanto username e password;
5. invia la richiesta al service;
6. mostra un messaggio di successo;
7. dopo 900 millisecondi porta l'utente al login, passando lo username come query parameter;
8. in caso di errore mostra un messaggio e rimuove lo stato `busy`.

Il backend applica a sua volta i propri vincoli: username da 3 a 50 caratteri e password di almeno 8 caratteri.

---

# Parte 16 — Il catalogo prodotti: leggere e comprendere tutto il flusso

Il catalogo è la schermata più completa del laboratorio. Combina componenti, form, service, chiamate HTTP, signals, computed, routing e template.

File TypeScript: `features/products/products.component.ts`.  
File HTML: `features/products/products.component.html`.

## 16.1 Decoratore e dichiarazione del componente

```typescript
@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './products.component.html'
})
export class ProductsComponent implements OnInit {
```

- `selector`: nome del componente;
- `standalone`: non richiede un modulo Angular;
- `imports`: importa le funzionalità utilizzate nel template;
- `templateUrl`: indica il template HTML esterno;
- `implements OnInit`: dichiara che la classe implementa il lifecycle hook `ngOnInit`.

## 16.2 Lifecycle: `ngOnInit`

Angular gestisce la creazione, l'aggiornamento e la distruzione dei componenti. Queste fasi sono dette **lifecycle**.

```typescript
ngOnInit(): void {
  this.loadProducts();
}
```

`ngOnInit` viene eseguito quando il componente è stato inizializzato. In questa schermata viene utilizzato per caricare il catalogo appena si entra nella pagina.

## 16.3 Iniezione dei service

```typescript
private readonly fb = inject(FormBuilder);
private readonly productsApi = inject(ProductService);
readonly auth = inject(AuthService);
private readonly router = inject(Router);
```

- `FormBuilder`: costruisce il form prodotto;
- `ProductService`: esegue le chiamate CRUD;
- `AuthService`: espone username e logout;
- `Router`: permette di tornare al login.

`auth` è `readonly` e non `private` perché il template deve poter leggere `auth.username()`.

## 16.4 Signal e computed della pagina

```typescript
readonly currentYear = new Date().getFullYear();
readonly products = signal<Product[]>([]);
readonly search = signal('');
readonly loading = signal(true);
readonly saving = signal(false);
readonly dialogOpen = signal(false);
readonly editingProduct = signal<Product | null>(null);
readonly error = signal<string | null>(null);
readonly notice = signal<string | null>(null);
```

| Proprietà | Significato |
|---|---|
| `currentYear` | Anno corrente, usato nel footer |
| `products` | Elenco completo caricato dal backend |
| `search` | Testo inserito nella ricerca |
| `loading` | Caricamento iniziale o aggiornamento in corso |
| `saving` | Salvataggio prodotto in corso |
| `dialogOpen` | Dialog di creazione/modifica aperto |
| `editingProduct` | Prodotto in modifica oppure `null` per una nuova creazione |
| `error` | Messaggio di errore visualizzabile |
| `notice` | Messaggio di conferma dell'ultima operazione |

I computed `filteredProducts`, `categoryCount` e `totalValue` sono descritti nella Parte 6.

## 16.5 Form prodotto

```typescript
readonly form = this.fb.nonNullable.group({
  name: ['', [Validators.required, Validators.maxLength(120)]],
  description: [''],
  price: [0.01, [Validators.required, Validators.min(0.01)]],
  category: ['', [Validators.required, Validators.maxLength(80)]],
  brand: ['']
});
```

Nome, prezzo e categoria sono obbligatori. Descrizione e brand sono facoltativi. Il prezzo iniziale è `0.01` per rispettare il validator minimo.

## 16.6 Caricare i prodotti: `loadProducts()`

```typescript
loadProducts(): void {
  this.loading.set(true);
  this.error.set(null);
  this.productsApi.findAll().subscribe({
    next: products => {
      this.products.set(products);
      this.loading.set(false);
    },
    error: error => {
      this.error.set(toUiError(error, 'Impossibile caricare i prodotti.'));
      this.loading.set(false);
    }
  });
}
```

1. visualizza lo stato di caricamento;
2. cancella un eventuale errore precedente;
3. chiede al `ProductService` tutti i prodotti;
4. al successo aggiorna il signal `products`;
5. al termine rimuove lo spinner;
6. in caso di errore mostra un messaggio e rimuove comunque lo spinner.

## 16.7 Aggiornare la ricerca

```typescript
updateSearch(event: Event): void {
  this.search.set((event.target as HTMLInputElement).value);
}
```

Il template passa l'evento input. Il metodo legge il valore digitato e aggiorna il signal `search`. Il computed `filteredProducts` reagisce automaticamente al cambiamento: non serve invocarlo manualmente.

## 16.8 Aprire il dialog di creazione

```typescript
openCreateDialog(): void {
  this.editingProduct.set(null);
  this.form.reset({ name: '', description: '', price: 0.01, category: '', brand: '' });
  this.error.set(null);
  this.dialogOpen.set(true);
}
```

- imposta `editingProduct` a `null`, quindi il form rappresenta una nuova risorsa;
- resetta il form con valori iniziali;
- pulisce l'errore;
- apre il dialog.

## 16.9 Aprire il dialog di modifica

```typescript
openEditDialog(product: Product): void {
  this.editingProduct.set(product);
  this.form.reset({
    name: product.name,
    description: product.description ?? '',
    price: Number(product.price),
    category: product.category,
    brand: product.brand ?? ''
  });
  this.error.set(null);
  this.dialogOpen.set(true);
}
```

A differenza della creazione, qui il componente riceve un prodotto esistente e copia i suoi valori nel form. I campi nullable `description` e `brand` vengono trasformati in stringa vuota quando sono `null`, così il form non deve gestire valori nulli.

## 16.10 Chiudere il dialog

```typescript
closeDialog(): void {
  if (this.saving()) return;
  this.dialogOpen.set(false);
  this.editingProduct.set(null);
}
```

Il dialog non può essere chiuso mentre un salvataggio è in corso. Terminata l'operazione, lo stato viene riportato a una nuova apertura.

## 16.11 Salvare: creare oppure aggiornare

```typescript
saveProduct(): void {
  this.error.set(null);
  if (this.form.invalid) {
    this.form.markAllAsTouched();
    return;
  }

  const values = this.form.getRawValue();
  const request: ProductRequest = {
    name: values.name.trim(),
    description: values.description.trim(),
    price: Number(values.price),
    category: values.category.trim(),
    brand: values.brand.trim()
  };

  const current = this.editingProduct();
  const operation = current
    ? this.productsApi.update(current.id, request)
    : this.productsApi.create(request);

  this.saving.set(true);
  operation.subscribe({
    next: () => {
      this.notice.set(current ? 'Prodotto aggiornato.' : 'Prodotto creato.');
      this.dialogOpen.set(false);
      this.editingProduct.set(null);
      this.saving.set(false);
      this.loadProducts();
    },
    error: error => {
      this.error.set(toUiError(error, 'Salvataggio non riuscito.'));
      this.saving.set(false);
    }
  });
}
```

### Spiegazione passo per passo

1. Rimuove il messaggio precedente.
2. Controlla la validità del form. Se è invalido, mostra i campi toccati e non invia alcuna richiesta.
3. `getRawValue()` legge i valori.
4. `trim()` elimina spazi iniziali e finali da nome, descrizione, categoria e brand.
5. `Number(values.price)` converte il valore del campo numerico in un numero TypeScript.
6. Legge `editingProduct`: se contiene un prodotto, è una modifica; se è `null`, è una creazione.
7. Prepara l'Observable corretto: `update` oppure `create`.
8. Imposta `saving` a true.
9. Sottoscrive l'Observable.
10. Al successo mostra un messaggio, chiude il dialog e ricarica il catalogo.
11. In caso di errore mostra il messaggio e riabilita il form.

### Perché si prepara `ProductRequest`?

Il form contiene i valori inseriti dall'utente, ma l'API si aspetta un oggetto con una struttura precisa. `ProductRequest` è il contratto che definisce tale struttura.

### Perché il codice usa POST e PUT in modo condizionale?

- Creazione: `POST /api/products`.
- Modifica: `PUT /api/products/{id}`.

Il componente sceglie l'operazione in base a `editingProduct`.

## 16.12 Eliminare un prodotto

```typescript
deleteProduct(product: Product): void {
  const confirmed = window.confirm(`Vuoi eliminare il prodotto "${product.name}"?`);
  if (!confirmed) return;

  this.notice.set(null);
  this.productsApi.delete(product.id).subscribe({
    next: () => {
      this.notice.set(`Prodotto "${product.name}" eliminato.`);
      this.loadProducts();
    },
    error: error => this.error.set(toUiError(error, 'Eliminazione non riuscita.'))
  });
}
```

Prima di eliminare, `window.confirm` mostra una conferma del browser. Se l'utente annulla, il metodo termina. Altrimenti chiama il service e ricarica l'elenco dopo il successo.

La risposta dell'API è `204 No Content`: non c'è un prodotto da leggere nel callback `next`.

## 16.13 Formattare il prezzo

```typescript
formatPrice(value: number): string {
  return new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR'
  }).format(value);
}
```

`Intl.NumberFormat` è una funzionalità nativa JavaScript per formattare numeri secondo una lingua e una convenzione. Con `it-IT` e `EUR`, il prezzo viene mostrato in formato italiano, ad esempio `89,90 €`.

## 16.14 Logout

```typescript
logout(): void {
  this.auth.logout();
  this.router.navigateByUrl('/login');
}
```

Il logout elimina il token dal browser tramite `AuthService` e porta l'utente alla pagina di login. In questo laboratorio non esiste un endpoint backend di logout: il JWT è stateless e il client cancella la propria copia.

---

# Parte 17 — Leggere il template HTML del catalogo

Il template `products.component.html` è lungo, ma usa sempre gli stessi concetti: elementi HTML, classi CSS e binding Angular.

## 17.1 Layout generale

```html
<div class="app-shell">
  <aside class="sidebar"> ... </aside>
  <main class="main-content"> ... </main>
</div>
```

- `div`: contenitore generico;
- `aside`: contenuto complementare, qui la sidebar;
- `main`: contenuto principale della pagina;
- `class`: collega il markup alle regole CSS.

## 17.2 Username e iniziale utente

```html
{{ (auth.username() ?? 'U').slice(0, 1).toUpperCase() }}
```

1. legge username dal service;
2. se è `null`, usa `U`;
3. `slice(0, 1)` prende il primo carattere;
4. `toUpperCase()` lo converte in maiuscolo.

È un esempio di espressione JavaScript utilizzata nell'interpolazione Angular.

## 17.3 Pulsante logout

```html
<button type="button" (click)="logout()">Esci</button>
```

Il click richiama il metodo `logout` del componente.

## 17.4 Pulsante nuovo prodotto

```html
<button type="button" (click)="openCreateDialog()">
  Nuovo prodotto
</button>
```

L'evento click apre il dialog e prepara un form vuoto.

## 17.5 Messaggi di conferma ed errore

```html
@if (notice()) {
  <div class="alert alert-success">
    <span>{{ notice() }}</span>
    <button type="button" (click)="notice.set(null)">×</button>
  </div>
}
```

Il messaggio viene mostrato solo quando `notice()` contiene una stringa. Il pulsante chiude l'avviso impostando il signal a `null`.

## 17.6 Statistiche

```html
<strong>{{ products().length }}</strong>
<strong>{{ categoryCount() }}</strong>
<strong>{{ formatPrice(totalValue()) }}</strong>
```

Le tre statistiche sono calcolate dal componente:

- numero prodotti;
- numero categorie uniche;
- somma dei prezzi.

## 17.7 Campo ricerca

```html
<input
  type="search"
  [value]="search()"
  (input)="updateSearch($event)"
  placeholder="Cerca per nome, brand o categoria…"
>
```

Qui si vedono insieme due binding:

- `[value]` mostra nel campo il valore corrente del signal;
- `(input)` intercetta ciò che viene digitato.

Quando l'utente digita, `updateSearch` aggiorna `search`; il computed `filteredProducts` ricalcola il risultato.

## 17.8 Stati di caricamento, lista vuota e risultati

```html
@if (loading()) {
  <p>Caricamento catalogo…</p>
} @else if (filteredProducts().length === 0) {
  <p>Nessun prodotto trovato</p>
} @else {
  <!-- griglia prodotti -->
}
```

La schermata non mostra una lista vuota mentre i dati stanno ancora arrivando: mostra prima il caricamento. Terminata la chiamata:

- se non ci sono risultati mostra il messaggio vuoto;
- se ci sono risultati mostra le schede.

## 17.9 Scheda prodotto e `@for`

```html
@for (product of filteredProducts(); track product.id) {
  <article class="product-card">
    <span>{{ product.category }}</span>
    <h3>{{ product.name }}</h3>
    <p>{{ product.brand || 'Brand non specificato' }}</p>
    <p>{{ product.description || 'Nessuna descrizione disponibile.' }}</p>
    <strong>{{ formatPrice(product.price) }}</strong>
  </article>
}
```

- `article` rappresenta una scheda indipendente;
- le proprietà `product.name`, `product.category`, ecc. vengono lette dall'oggetto corrente;
- `||` usa il testo alternativo quando il valore è falsy, ad esempio stringa vuota o `null`;
- `track product.id` identifica stabilmente la scheda.

## 17.10 Pulsanti modifica ed elimina

```html
<button type="button" (click)="openEditDialog(product)">Modifica</button>
<button type="button" (click)="deleteProduct(product)">Elimina</button>
```

Il primo passa al metodo il prodotto da modificare. Il secondo passa il prodotto al metodo di eliminazione.

## 17.11 Dialog di creazione/modifica

```html
@if (dialogOpen()) {
  <div class="dialog-backdrop" (click)="closeDialog()">
    <section
      class="product-dialog"
      role="dialog"
      aria-modal="true"
      (click)="$event.stopPropagation()"
    >
      ...
    </section>
  </div>
}
```

- il dialog esiste nel DOM solo quando `dialogOpen()` è true;
- cliccando sullo sfondo si chiama `closeDialog()`;
- `stopPropagation()` evita che un click dentro la finestra risalga al contenitore esterno e la chiuda;
- gli attributi `role` e `aria-modal` aiutano le tecnologie assistive.

Il form dentro al dialog usa `[formGroup]` e `formControlName`, esattamente come spiegato nella Parte 8.

---

# Parte 18 — CSS: dare forma all'interfaccia

## 18.1 Il ruolo del CSS

Il CSS definisce come appaiono gli elementi HTML: colori, caratteri, dimensioni, spaziature, allineamenti, bordi e comportamento su schermi diversi.

In questo progetto non è stato introdotto Bootstrap o Material: l'interfaccia è formata da HTML e CSS scritti nel repository.

## 18.2 Variabili CSS

All'inizio di `styles.css` troviamo:

```css
:root {
  --ink: #172033;
  --muted: #788196;
  --line: #e8ebf2;
  --surface: #ffffff;
  --canvas: #f5f6fa;
  --primary: #6458dc;
  --primary-dark: #5146c4;
}
```

Le proprietà che iniziano con `--` sono variabili CSS. Si riutilizzano con `var(...)`:

```css
.button-primary {
  background: var(--primary);
}
```

Se si cambia `--primary`, tutti gli elementi che usano quella variabile assumono il nuovo colore.

## 18.3 Selettori e classi

```css
.button-primary { ... }
```

Il punto iniziale indica che il selettore riguarda gli elementi con `class="button-primary"`.

```html
<button class="button button-primary">Accedi</button>
```

L'elemento possiede due classi: `button` e `button-primary`. Le regole di entrambe vengono applicate.

## 18.4 Flexbox e Grid

Nel progetto si utilizzano due strumenti CSS per disporre gli elementi.

**Flexbox** organizza gli elementi lungo un asse:

```css
.page-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
}
```

- `display: flex`: attiva Flexbox;
- `align-items`: allinea gli elementi sull'asse trasversale;
- `justify-content`: distribuisce lo spazio sull'asse principale.

**CSS Grid** organizza gli elementi in righe e colonne:

```css
.product-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}
```

Questa regola crea tre colonne di larghezza proporzionale e uno spazio di 14 pixel tra le schede.

## 18.5 Responsive design

Il progetto usa media query:

```css
@media (max-width: 650px) {
  .stats-grid { grid-template-columns: 1fr; }
  .product-grid { grid-template-columns: 1fr; }
}
```

Quando lo schermo è largo al massimo 650 pixel, le statistiche e le schede vengono disposte su una sola colonna. Questo permette alla UI di adattarsi a smartphone e tablet.

## 18.6 Come collegare una classe CSS a un elemento Angular

```html
<article class="product-card">
  <h3>{{ product.name }}</h3>
</article>
```

Angular non interpreta direttamente `product-card` come una funzione: è il browser che legge la classe HTML e applica la regola CSS corrispondente.

La logica rimane separata:

- TypeScript decide i dati e i comportamenti;
- HTML descrive la struttura;
- CSS controlla la presentazione.

---

# Parte 19 — Avviare il laboratorio passo per passo

## 19.1 Verificare gli strumenti

Aprire un terminale e verificare:

```bash
node --version
npm --version
java -version
docker --version
docker compose version
```

Per Angular 21 utilizzare una versione Node inclusa nella matrice ufficiale (consigliata Node 24 LTS). Il backend del repository richiede Java 25.

## 19.2 Installare il frontend

Dalla root del repository:

```bash
cd frontend
npm install
```

Questa operazione scarica dipendenze e Angular CLI locale. Non deve essere ripetuta a ogni avvio, ma va eseguita quando si clona il repository la prima volta o quando cambiano le dipendenze.

## 19.3 Avviare PostgreSQL

Aprire un terminale nella root del repository:

```bash
docker compose up -d postgres-db
docker compose ps
```

Il servizio `postgres-db` usa l'immagine PostgreSQL 16 e pubblica la porta container 5432 sulla porta host 5433.

Lo script `init-db/01-create-test-db.sql` crea il database `local_db_migration`. Questo è il database usato dal profilo `test` in questo laboratorio.

## 19.4 Avviare Spring Boot

Si può avviare il backend da IntelliJ oppure da VS Code. Per utilizzare i comandi riportati qui sotto, aprire un terminale nella root del repository.

### PowerShell

```powershell
$env:SPRING_PROFILES_ACTIVE="test"
$env:SPRING_DATASOURCE_URL="jdbc:postgresql://localhost:5433/local_db_migration"
$env:SPRING_DATASOURCE_USERNAME="postgres"
$env:SPRING_DATASOURCE_PASSWORD="password"
$env:JWT_SECRET="a8N2vR5xK9mP4sT7wY3zB6dF0hJ1qL8cE5gU9iO2pA4="
$env:APP_KAFKA_ENABLED="false"
$env:APP_CAMEL_ENABLED="false"
$env:APP_CORS_ALLOWED_ORIGINS="http://localhost:4200"
.\mvnw.cmd spring-boot:run
```

### Git Bash / Linux / macOS

```bash
export SPRING_PROFILES_ACTIVE=test
export SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5433/local_db_migration
export SPRING_DATASOURCE_USERNAME=postgres
export SPRING_DATASOURCE_PASSWORD=password
export JWT_SECRET='a8N2vR5xK9mP4sT7wY3zB6dF0hJ1qL8cE5gU9iO2pA4='
export APP_KAFKA_ENABLED=false
export APP_CAMEL_ENABLED=false
export APP_CORS_ALLOWED_ORIGINS=http://localhost:4200
./mvnw spring-boot:run
```

Il backend richiede Java 25 secondo il progetto. Kafka e Camel vengono disabilitati perché non sono necessari per la lezione Angular.

**Nota sui segreti:** il valore JWT mostrato è una chiave di laboratorio già predisposta nel progetto. È solo per uso locale e non deve essere riutilizzata in un ambiente reale.

In alternativa, il repository contiene il task VS Code `Backend: avvia Spring Boot (profilo test)` che imposta queste variabili per il processo.

## 19.5 Avviare Angular

Aprire un nuovo terminale. La directory deve essere `frontend`:

```bash
cd frontend
npm start
```

Lo script `start` esegue:

```bash
ng serve --proxy-config proxy.conf.json
```

Il server di sviluppo è normalmente disponibile su:

```text
http://localhost:4200
```

L'eventuale modifica ai file del frontend viene rilevata dal server e il browser aggiorna la pagina.

## 19.6 Verificare che il backend risponda

Aprire il browser o utilizzare un client HTTP:

- `http://localhost:8080` è la base del backend, ma non è detto che abbia una pagina HTML;
- il frontend usa `/api/auth/register`, `/api/auth/login` e `/api/products`;
- `/api/products` richiede un token, quindi una risposta 401 senza login è coerente con la sicurezza configurata.

## 19.7 Task disponibili in VS Code

Il file `.vscode/tasks.json` contiene task per:

- avviare PostgreSQL;
- avviare Spring Boot con il profilo `test`;
- avviare Angular;
- creare la build di produzione.

Per eseguirli: **Terminal → Run Task…** e selezionare il task desiderato.

È possibile anche avviare il backend da IntelliJ e Angular da VS Code. La condizione è che entrambi usino gli stessi host e porte previsti dal proxy e dalla configurazione CORS.

---

# Parte 20 — Esercitazione guidata: provare il flusso completo

## 20.1 Registrare un utente

1. Aprire `http://localhost:4200/register`.
2. Inserire uno username lungo almeno 3 caratteri e massimo 50.
3. Inserire una password di almeno 8 caratteri.
4. Ripetere la password nel campo di conferma.
5. Premere **Crea account**.
6. Verificare il messaggio di successo e il passaggio alla pagina login.

Il backend crea un utente con ruolo `USER`. La conferma password viene controllata soltanto nel frontend e non viene inviata all'API.

## 20.2 Effettuare il login

1. Inserire username e password appena creati.
2. Premere **Accedi**.
3. Al successo il browser naviga a `/products`.
4. Il token viene memorizzato in `sessionStorage`.

Per una dimostrazione didattica è possibile aprire gli strumenti sviluppatore del browser (`F12`) e consultare **Application/Storage → Session Storage**. Non copiare o condividere token reali: chi possiede un token valido può utilizzarlo finché non scade.

## 20.3 Creare un prodotto

Esempio:

| Campo | Valore |
|---|---|
| Nome | Mechanical Keyboard |
| Descrizione | Tastiera meccanica compatta |
| Prezzo | 89.90 |
| Categoria | Periferiche |
| Brand | Keychron |

Premere **Nuovo prodotto**, compilare il form e salvare.

Osservare:

1. Angular valida i campi;
2. il componente costruisce `ProductRequest`;
3. `ProductService` esegue POST;
4. l'interceptor aggiunge il JWT;
5. Spring Security verifica il token;
6. Spring Boot salva il prodotto;
7. il componente ricarica la lista.

## 20.4 Modificare un prodotto

Premere l'icona di modifica di una scheda. Il dialog viene precompilato con i dati già presenti. Dopo la modifica, il frontend invia PUT con l'id nel percorso e `ProductRequest` nel body.

## 20.5 Cercare un prodotto

Digitare parte del nome, della categoria, del brand o della descrizione. La ricerca è locale sul browser: non invia una nuova query al backend a ogni carattere. Il computed filtra l'array già caricato.

## 20.6 Eliminare un prodotto

Premere il pulsante elimina, confermare nel popup del browser e osservare la chiamata DELETE. Il backend risponde con 204 e il frontend ricarica il catalogo.

## 20.7 Logout e scadenza token

Premere **Esci**. Il service elimina il token e il router apre il login. Provare poi ad accedere direttamente a `/products`: la guard reindirizza al login.

Il token backend scade dopo 900 secondi. Se una chiamata protetta restituisce 401, l'interceptor elimina la sessione e riporta l'utente al login mostrando l'avviso di sessione scaduta.

---

# Parte 21 — Troubleshooting

| Problema | Possibile causa e verifica |
|---|---|
| `node: command not found` | Terminale aperto prima dell'installazione o PATH non aggiornato. Chiudere e riaprire VS Code e controllare `node --version`. |
| `npm: command not found` | Installazione Node incompleta o PATH non aggiornato. Verificare `npm --version` in PowerShell e riaprire VS Code. |
| Node 26 con Angular 21 | Node 26 non è nella matrice Angular 21. Utilizzare Node 24 LTS o Node 22.12+. |
| `ng: command not found` | Non eseguire `ng` globalmente: entrare in `frontend`, eseguire `npm install` e poi `npm start`. Lo script richiama la CLI locale. |
| `npm install` fallisce | Verificare versione Node, rete aziendale/proxy, certificati e messaggio completo npm. |
| `npm start` non trova package.json | Il terminale non è nella cartella `frontend`. Eseguire `cd frontend`. |
| Porta 4200 occupata | Avviare con `npm start -- --port 4300`; ricordare che il proxy punta sempre a Spring Boot 8080. Se si usa proxy, l'origine browser è 4300 e il backend CORS va aggiornato solo per chiamate dirette o se richiesto dall'architettura. |
| Backend non raggiungibile | Verificare che Spring Boot sia in esecuzione su 8080 e che il proxy punti a `http://localhost:8080`. |
| PostgreSQL connection refused | Avviare `docker compose up -d postgres-db` e verificare la porta 5433. |
| Login 401 | Credenziali errate oppure utente non registrato. Controllare i log backend. |
| GET prodotti 401 | Token assente, scaduto o non inviato. Verificare sessionStorage e interceptor. |
| Risposta 403 | L'utente è autenticato ma non possiede il ruolo richiesto. |
| Errore CORS | Controllare `APP_CORS_ALLOWED_ORIGINS`, `SecurityConfig` e il proxy Angular. Verificare che gli URL nel service inizino con `/api/`. |
| 404 su `/api/products` | Verificare endpoint, backend avviato e versione del progetto. |
| Form non invia | Verificare `form.invalid`, i validator e i collegamenti `formControlName`. |
| Il pulsante resta disabilitato | Verificare il signal `busy()` o `saving()` e che i callback `error` e `next` riportino lo stato a false. |

---

# Parte 22 — Glossario essenziale

| Termine | Definizione |
|---|---|
| Frontend | Parte dell'applicazione con cui interagisce l'utente |
| Backend | Parte server che espone API e gestisce logica e dati |
| Browser | Programma che visualizza ed esegue l'applicazione web |
| HTML | Linguaggio che descrive la struttura della pagina |
| CSS | Linguaggio che definisce la presentazione grafica |
| JavaScript | Linguaggio eseguito nel browser e, con Node.js, anche fuori dal browser |
| TypeScript | Superset tipizzato di JavaScript, compilato in JavaScript |
| Node.js | Runtime JavaScript utilizzato anche dagli strumenti Angular |
| npm | Gestore dei pacchetti JavaScript |
| Angular CLI | Strumento da terminale per gestire un progetto Angular |
| Componente | Unità dell'interfaccia formata da classe, template e stili |
| Template | HTML arricchito dalla sintassi Angular |
| Service | Classe che incapsula logica riutilizzabile |
| Dependency Injection | Meccanismo con cui una classe riceve le proprie dipendenze |
| Signal | Contenitore reattivo di un valore |
| Observable | Rappresentazione di un flusso asincrono di valori/eventi |
| Routing | Associazione tra URL e componenti |
| Guard | Controllo che decide se una navigazione può proseguire |
| Interceptor | Middleware che osserva o modifica richieste/risposte HTTP |
| Reactive Form | Form il cui modello e stato sono gestiti da Angular |
| REST API | Interfaccia HTTP che espone risorse e operazioni |
| JSON | Formato testuale usato per scambiare dati |
| JWT | Token firmato che trasporta claim, ad esempio subject e scadenza |
| CORS | Meccanismo con cui il server autorizza richieste browser cross-origin |
| Proxy | Componente che inoltra una richiesta verso un altro server |
| Build | Processo che trasforma sorgenti e dipendenze negli artefatti distribuibili |

---

# Riferimenti ufficiali

- Angular — Installazione: <https://angular.dev/installation>
- Angular — Compatibilità versioni: <https://angular.dev/reference/versions>
- Angular — Componenti: <https://angular.dev/guide/components>
- Angular — Signals: <https://angular.dev/guide/signals>
- Angular — Routing: <https://angular.dev/guide/routing>
- Angular — Reactive Forms: <https://angular.dev/guide/forms/reactive-forms>
- Angular — HttpClient: <https://angular.dev/guide/http>
- Angular — Interceptors: <https://angular.dev/guide/http/interceptors>
- Angular — Route Guards: <https://angular.dev/guide/routing/route-guards>
- Angular — Zoneless: <https://angular.dev/guide/zoneless>
- Node.js: <https://nodejs.org/>
- Visual Studio Code: <https://code.visualstudio.com/docs>

