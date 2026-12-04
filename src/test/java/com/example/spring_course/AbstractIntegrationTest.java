package com.example.spring_course;

import com.example.spring_course.controller.model.LoginRequest;
import com.example.spring_course.controller.model.TokenResponse;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.resttestclient.TestRestTemplate;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureTestRestTemplate;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.ClientHttpRequestInterceptor;
import org.springframework.test.context.ActiveProfiles;
import org.testcontainers.mongodb.MongoDBContainer;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureTestRestTemplate
@ActiveProfiles("test")
public abstract class AbstractIntegrationTest {

    /*
     * Singleton container: avviati una sola volta per l'intera JVM e fermati da Ryuk
     * a fine esecuzione. Con @Testcontainers/@Container verrebbero fermati al termine
     * di ogni classe, mentre il contesto Spring messo in cache continuerebbe a puntare
     * alle porte dei container ormai spenti.
     */
    @ServiceConnection
    static final PostgreSQLContainer postgres =
            new PostgreSQLContainer("postgres:16-alpine")
                    .withDatabaseName("testdb")
                    .withUsername("test")
                    .withPassword("test");

    @ServiceConnection
    static final MongoDBContainer mongo =
            new MongoDBContainer("mongo:8.0");

    static {
        postgres.start();
        mongo.start();
    }

    @Autowired
    protected TestRestTemplate restTemplate;

    /**
     * Gli endpoint /api sono protetti da JWT: prima di ogni test si esegue il login
     * con l'utente admin creato all'avvio (SecurityConfig#createAdmin) e si aggiunge
     * l'header Authorization a tutte le richieste del TestRestTemplate.
     */
    @BeforeEach
    void authenticateAsAdmin() {
        List<ClientHttpRequestInterceptor> interceptors =
                restTemplate.getRestTemplate().getInterceptors();
        interceptors.removeIf(BearerTokenInterceptor.class::isInstance);

        ResponseEntity<TokenResponse> login = restTemplate.postForEntity(
                "/api/auth/login",
                new LoginRequest("admin", "admin123"),
                TokenResponse.class
        );
        assertEquals(HttpStatus.OK, login.getStatusCode());
        assertNotNull(login.getBody());

        interceptors.add(new BearerTokenInterceptor(login.getBody().accessToken()));
    }

    private record BearerTokenInterceptor(String token) implements ClientHttpRequestInterceptor {
        @Override
        public org.springframework.http.client.ClientHttpResponse intercept(
                org.springframework.http.HttpRequest request,
                byte[] body,
                org.springframework.http.client.ClientHttpRequestExecution execution)
                throws java.io.IOException {
            request.getHeaders().setBearerAuth(token);
            return execution.execute(request, body);
        }
    }
}
