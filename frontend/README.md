# Spring Course Frontend (Angular)

Frontend didattico standalone che consuma le REST API del backend Spring Boot.

## Avvio rapido

1. Avviare PostgreSQL e Spring Boot seguendo `../docs/lezione-frontend-angular.md`.
2. Installare Node.js compatibile con Angular 21 (consigliato Node 24 LTS oppure Node 22.12+; Node 26 non è nella matrice Angular 21).
3. Da questa cartella eseguire:

   ```bash
   npm install
   npm start
   ```

4. Aprire http://localhost:4200.

Il dev server inoltra `/api/**` a `http://localhost:8080` tramite `proxy.conf.json`.

La dispensa completa, che parte dai fondamenti di frontend e spiega i file del progetto passo passo, si trova in `../docs/lezione-frontend-angular.md`.
