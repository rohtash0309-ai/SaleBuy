
package com.salebuy.backend.controller;

import com.salebuy.backend.entity.Product;
import com.salebuy.backend.repository.ProductRepository;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/products")
public class AdminProductController {

    private final ProductRepository productRepository;

    public AdminProductController(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    // GET ALL PRODUCTS
    @GetMapping
    public ResponseEntity<List<Product>> getAllProducts(
            @RequestParam(required = false) String q) {

        List<Product> products;

        if (q == null || q.isBlank()) {
            products = productRepository.findAllProductsForAdmin();
        } else {
            products = productRepository.searchProductsForAdmin(q.trim());
        }

        return ResponseEntity.ok(products);
    }

    // GET PRODUCT DETAILS
    @GetMapping("/{id}")
    public ResponseEntity<Product> getProductById(
            @PathVariable Long id) {

        return productRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // HIDE OR RESTORE PRODUCT
    @PutMapping("/{id}/availability")
    public ResponseEntity<?> updateAvailability(
            @PathVariable Long id,
            @RequestBody Map<String, Boolean> request) {

        Boolean available = request.get("available");

        if (available == null) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "Availability is required.")
            );
        }

        return productRepository.findById(id)
                .map(product -> {
                    product.setAvailable(available);
                    Product updated = productRepository.save(product);

                    return ResponseEntity.ok(updated);
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // ADMIN: FEATURE OR REMOVE FEATURED PRODUCT
    @PutMapping("/{id}/featured")
    public ResponseEntity<?> updateFeatured(
            @PathVariable Long id,
            @RequestBody Map<String, Boolean> request) {

        Boolean featured = request.get("featured");

        if (featured == null) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "Featured status is required.")
            );
        }

        return productRepository.findById(id)
                .map(product -> {

                    if (featured && !product.isAvailable()) {
                        return ResponseEntity.badRequest().body(
                                Map.of("message",
                                        "Unavailable products cannot be featured.")
                        );
                    }

                    product.setFeatured(featured);

                    Product updated = productRepository.save(product);

                    return ResponseEntity.ok(updated);
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // ADMIN: UPDATE FEATURED PRODUCT DISPLAY ORDER
    @PutMapping("/{id}/featured-order")
    public ResponseEntity<?> updateFeaturedOrder(
            @PathVariable Long id,
            @RequestBody Map<String, Integer> request) {

        Integer order = request.get("featuredOrder");

        if (order == null || order < 0) {
            return ResponseEntity.badRequest().body(
                    Map.of("message",
                            "A valid featured order is required.")
            );
        }

        return productRepository.findById(id)
                .map(product -> {

                    if (!product.isFeatured()) {
                        return ResponseEntity.badRequest().body(
                                Map.of("message",
                                        "Only featured products can have a display order.")
                        );
                    }

                    product.setFeaturedOrder(order);

                    Product updated = productRepository.save(product);

                    return ResponseEntity.ok(updated);
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // TOTAL PRODUCT COUNT
    @GetMapping("/count")
    public ResponseEntity<Map<String, Long>> getProductCount() {

        return ResponseEntity.ok(
                Map.of("totalProducts", productRepository.count())
        );
    }
}
