package com.example.spring_course.service;

import com.example.spring_course.controller.model.ProductRequest;
import com.example.spring_course.controller.model.ProductResponse;
import com.example.spring_course.repository.ProductRepository;
import com.example.spring_course.repository.mapper.ProductMapper;
import com.example.spring_course.repository.model.Product;
import com.example.spring_course.kafka.model.ProductEvent;
import com.example.spring_course.kafka.model.ProductEventType;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.CachePut;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final ProductMapper productMapper;
    private final ApplicationEventPublisher eventPublisher;

    public ProductService(ProductRepository productRepository,
                          ProductMapper productMapper,
                          ApplicationEventPublisher eventPublisher) {
        this.productRepository = productRepository;
        this.productMapper = productMapper;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public ProductResponse create(ProductRequest request) {
        Product product = productMapper.toEntity(request);

        Product savedProduct = productRepository.save(product);
        publishProductEvent(ProductEventType.CREATED, savedProduct);

        return productMapper.toResponse(savedProduct);
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> findAll() {
        return productRepository.findAll()
                .stream()
                .map(productMapper::toResponse)
                .toList();
    }

    @Cacheable(value = "products", key = "#id")
    @Transactional(readOnly = true)
    public ProductResponse findById(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Product not found"));

        return productMapper.toResponse(product);
    }

    @CachePut(value = "products", key = "#id")
    @Transactional
    public ProductResponse update(Long id, ProductRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Product not found"));

        product.setName(request.name());
        product.setDescription(request.description());
        product.setPrice(request.price());
        product.setCategory(request.category());
        product.setBrand(request.brand());

        Product updatedProduct = productRepository.save(product);
        publishProductEvent(ProductEventType.UPDATED, updatedProduct);

        return productMapper.toResponse(updatedProduct);
    }

    @CacheEvict(value = "products", key = "#id")
    @Transactional
    public void delete(Long id) {
        productRepository.findById(id).ifPresent(product -> {
            productRepository.delete(product);
            publishProductEvent(ProductEventType.DELETED, product);
        });
    }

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

        // Evento applicativo interno: il publisher Kafka lo inoltra soltanto dopo il commit.
        eventPublisher.publishEvent(event);
    }
}