
package com.salebuy.backend.controller;

import com.salebuy.backend.entity.Product;
import com.salebuy.backend.service.ProductService;
import com.salebuy.backend.repository.ProductRepository;

import com.salebuy.backend.entity.User;
import org.springframework.security.core.Authentication;
import com.salebuy.backend.entity.Shop;
import com.salebuy.backend.repository.ShopRepository;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final ProductService productService;
    private final ProductRepository productRepository;
    private final ShopRepository shopRepository;

   public ProductController(
        ProductService productService,
        ProductRepository productRepository,
        ShopRepository shopRepository) {

    this.productService = productService;
    this.productRepository = productRepository;
    this.shopRepository = shopRepository;
}

    // GET TOTAL PRODUCTS COUNT
    @GetMapping("/count")
    public ResponseEntity<Map<String, Long>> getTotalProducts() {

        long totalProducts = productRepository.count();

        return ResponseEntity.ok(
                Map.of("totalProducts", totalProducts)
        );
    }

   // Create a new product
@PostMapping("/shop/{shopId}")
public ResponseEntity<?> createProduct(
        @PathVariable String shopId,
        @RequestBody Product product,
        Authentication authentication) {

    if (authentication == null ||
            !(authentication.getPrincipal() instanceof User loggedInUser)) {
        return ResponseEntity.status(401).body("Unauthorized");
    }

    if (loggedInUser.getRole() != com.salebuy.backend.entity.Role.SELLER
            || !loggedInUser.isActive()) {
        return ResponseEntity.status(403).body("Access denied");
    }

    Shop shop = shopRepository.findByShopId(shopId)
            .orElse(null);

    if (shop == null) {
        return ResponseEntity.notFound().build();
    }

    if (shop.getSeller() == null
            || !shop.getSeller().getId().equals(loggedInUser.getId())
            || !shop.isActive()
            || !shop.getSeller().isActive()) {

        return ResponseEntity.status(403)
                .body("You are not authorized to add products to this shop.");
    }

    return productService.createProduct(shopId, product)
            .map(ResponseEntity::ok)
            .orElseGet(() -> ResponseEntity.notFound().build());
}

    // Get all products belonging to a shop
    @GetMapping("/shop/{shopId}")
    public ResponseEntity<List<Product>> getProductsByShop(
            @PathVariable String shopId) {

        return ResponseEntity.ok(
                productService.getProductsByShop(shopId)
        );
    }

  // Secure product image upload
@PostMapping(
        value = "/{productId}/upload-image",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
)
public ResponseEntity<?> uploadProductImage(
        @PathVariable Long productId,
        @RequestParam("file") MultipartFile file,
        Authentication authentication) {

    Product existingProduct = productRepository
            .findById(productId)
            .orElse(null);

    if (!isOwner(existingProduct, authentication)) {
        return ResponseEntity.status(403)
                .body("You are not authorized to upload an image for this product.");
    }

    if (file == null || file.isEmpty()) {
        return ResponseEntity.badRequest()
                .body("Please select an image.");
    }

    String contentType = file.getContentType();

    if (contentType == null ||
            !(contentType.equals("image/jpeg")
            || contentType.equals("image/png")
            || contentType.equals("image/webp"))) {
        return ResponseEntity.badRequest()
                .body("Only JPG, PNG, and WEBP images are allowed.");
    }

    if (file.getSize() > 5 * 1024 * 1024) {
        return ResponseEntity.badRequest()
                .body("Image size must be 5 MB or less.");
    }

    try {
        Path uploadDir =
                Paths.get("uploads").toAbsolutePath().normalize();

        Files.createDirectories(uploadDir);

        String extension = switch (contentType) {
            case "image/jpeg" -> ".jpg";
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> throw new IllegalArgumentException(
                    "Unsupported image type."
            );
        };

        String fileName = UUID.randomUUID() + extension;
        Path targetPath = uploadDir.resolve(fileName).normalize();

        if (!targetPath.startsWith(uploadDir)) {
            return ResponseEntity.badRequest()
                    .body("Invalid file path.");
        }

        file.transferTo(targetPath);

        String imageUrl = "/uploads/" + fileName;

        productService.updateProductImage(productId, imageUrl);

        return ResponseEntity.ok(
                Map.of("imageUrl", imageUrl)
        );

    } catch (IOException error) {
        return ResponseEntity.internalServerError()
                .body("Image upload failed.");
    }
}

    
 // Update the image URL of an existing product
@PutMapping("/{productId}/image")
public ResponseEntity<?> updateProductImage(
        @PathVariable Long productId,
        @RequestBody Map<String, String> request,
        Authentication authentication) {

    Product existingProduct = productRepository
            .findById(productId)
            .orElse(null);

    if (!isOwner(existingProduct, authentication)) {
        return ResponseEntity.status(403)
                .body("You are not authorized to update this product image.");
    }

    String imageUrl = request.get("imageUrl");

    if (imageUrl == null || imageUrl.isBlank()) {
        return ResponseEntity.badRequest()
                .body("Image URL is required.");
    }

    return productService.updateProductImage(productId, imageUrl)
            .map(ResponseEntity::ok)
            .orElseGet(() -> ResponseEntity.notFound().build());
}

    // Delete product
@DeleteMapping("/{productId}")
public ResponseEntity<?> deleteProduct(
        @PathVariable Long productId,
        Authentication authentication) {

    Product existingProduct = productRepository
            .findById(productId)
            .orElse(null);

    if (!isOwner(existingProduct, authentication)) {
        return ResponseEntity.status(403)
                .body("You are not authorized to delete this product.");
    }

    boolean deleted = productService.deleteProduct(productId);

    if (!deleted) {
        return ResponseEntity.notFound().build();
    }

    return ResponseEntity.ok(
            Map.of("message", "Product deleted successfully.")
    );
}

    // Update product details
@PutMapping("/{productId}")
public ResponseEntity<?> updateProduct(
        @PathVariable Long productId,
        @RequestBody Product updatedProduct,
        Authentication authentication) {

    Product existingProduct = productRepository
            .findById(productId)
            .orElse(null);

    if (!isOwner(existingProduct, authentication)) {
        return ResponseEntity.status(403)
                .body("You are not authorized to update this product.");
    }

    if (updatedProduct.getProductName() == null
            || updatedProduct.getProductName().isBlank()) {
        return ResponseEntity.badRequest()
                .body("Product name is required.");
    }

    if (updatedProduct.getDescription() == null
            || updatedProduct.getDescription().isBlank()) {
        return ResponseEntity.badRequest()
                .body("Product description is required.");
    }

    if (updatedProduct.getPrice() < 0
            || updatedProduct.getStock() < 0) {
        return ResponseEntity.badRequest()
                .body("Price and stock cannot be negative.");
    }

    // Preserve protected fields
    updatedProduct.setId(existingProduct.getId());
    updatedProduct.setShop(existingProduct.getShop());
    updatedProduct.setImageUrl(existingProduct.getImageUrl());

    return productService.updateProduct(productId, updatedProduct)
            .map(ResponseEntity::ok)
            .orElseGet(() -> ResponseEntity.notFound().build());
}
    // Search products by name
    @GetMapping("/search")
    public ResponseEntity<List<Product>> searchProducts(
            @RequestParam String name) {

        return ResponseEntity.ok(
                productService.searchProducts(name)
        );
    }

    // Filter products
    @GetMapping("/filter")
    public ResponseEntity<List<Product>> filterProducts(
            @RequestParam(required = false) String name,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "0") double minPrice,
            @RequestParam(defaultValue = "1000000000") double maxPrice,
            @RequestParam(required = false) String shopName) {

        if (minPrice < 0 || maxPrice < minPrice) {
            return ResponseEntity.badRequest().build();
        }

        return ResponseEntity.ok(
                productService.filterProducts(
                        name,
                        category,
                        minPrice,
                        maxPrice,
                        shopName
                )
        );
    }


    // PUBLIC HOMEPAGE: GET FEATURED PRODUCTS
    @GetMapping("/featured")
    public ResponseEntity<List<Product>> getFeaturedProducts() {

        return ResponseEntity.ok(
                productService.getFeaturedProducts()
        );
    }

    // PUBLIC HOMEPAGE: GET ALL ACTIVE PRODUCTS
    @GetMapping("/public")
    public ResponseEntity<List<Product>> getPublicProducts() {

        return ResponseEntity.ok(
                productService.getPublicProducts()
        );
    }


    private boolean isOwner(Product product, Authentication authentication) {

    if (product == null || authentication == null) {
        return false;
    }

    if (!(authentication.getPrincipal() instanceof User loggedInUser)) {
        return false;
    }

    if (loggedInUser.getRole() != com.salebuy.backend.entity.Role.SELLER
            || !loggedInUser.isActive()) {
        return false;
    }

   return product.getShop() != null
        && product.getShop().getSeller() != null
        && product.getShop().getSeller().getId()
                .equals(loggedInUser.getId())
        && product.getShop().isActive()
        && product.getShop().getSeller().isActive();
}
}
