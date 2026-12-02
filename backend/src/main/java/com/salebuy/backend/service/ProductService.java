
package com.salebuy.backend.service;

import com.salebuy.backend.entity.Product;
import com.salebuy.backend.entity.Shop;
import com.salebuy.backend.repository.ProductRepository;
import com.salebuy.backend.repository.ShopRepository;

import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final ShopRepository shopRepository;

    public ProductService(
            ProductRepository productRepository,
            ShopRepository shopRepository) {

        this.productRepository = productRepository;
        this.shopRepository = shopRepository;
    }

    // Check whether a shop and its seller are active
    private boolean isShopActive(Shop shop) {
        return shop != null
                && shop.isActive()
                && (shop.getSeller() == null
                    || shop.getSeller().isActive());
    }

    // Create a new product
    public Optional<Product> createProduct(
            String shopId, Product product) {

        Optional<Shop> shopOptional =
                shopRepository.findByShopId(shopId);

        if (shopOptional.isEmpty()
                || !isShopActive(shopOptional.get())) {
            return Optional.empty();
        }

        product.setShop(shopOptional.get());

        return Optional.of(productRepository.save(product));
    }

    // Get all products belonging to an active shop
    public List<Product> getProductsByShop(String shopId) {

        Optional<Shop> shopOptional =
                shopRepository.findByShopId(shopId);

        if (shopOptional.isEmpty()
                || !isShopActive(shopOptional.get())) {
            return List.of();
        }

        return productRepository.findByShop(shopOptional.get());
    }

    // Update product image
    public Optional<Product> updateProductImage(
            Long productId, String imageUrl) {

        Optional<Product> productOptional =
                productRepository.findById(productId);

        if (productOptional.isEmpty()) {
            return Optional.empty();
        }

        Product product = productOptional.get();

        if (!isShopActive(product.getShop())) {
            return Optional.empty();
        }

        product.setImageUrl(imageUrl);

        return Optional.of(productRepository.save(product));
    }

    // Update existing product details
    public Optional<Product> updateProduct(
            Long productId, Product updatedProduct) {

        Optional<Product> productOptional =
                productRepository.findById(productId);

        if (productOptional.isEmpty()) {
            return Optional.empty();
        }

        Product product = productOptional.get();

        if (!isShopActive(product.getShop())) {
            return Optional.empty();
        }

        product.setProductName(updatedProduct.getProductName());
        product.setDescription(updatedProduct.getDescription());
        product.setPrice(updatedProduct.getPrice());
        product.setStock(updatedProduct.getStock());
        product.setCategory(updatedProduct.getCategory());
        product.setAvailable(updatedProduct.isAvailable());

        return Optional.of(productRepository.save(product));
    }

    // Search products by name
    public List<Product> searchProducts(String name) {

        return productRepository
                .findByProductNameContainingIgnoreCase(name)
                .stream()
                .filter(product -> isShopActive(product.getShop()))
                .toList();
    }

    // Filter products
    public List<Product> filterProducts(
            String name,
            String category,
            double minPrice,
            double maxPrice,
            String shopName) {

        String searchName =
                (name == null || name.isBlank())
                        ? null : name.trim();

        String searchCategory =
                (category == null || category.isBlank())
                        ? null : category.trim();

        String searchShop =
                (shopName == null || shopName.isBlank())
                        ? null : shopName.trim();

        if (minPrice < 0 || maxPrice < minPrice) {
            throw new IllegalArgumentException(
                    "Invalid price range."
            );
        }

        return productRepository.filterProducts(
                searchName,
                searchCategory,
                minPrice,
                maxPrice,
                searchShop
        ).stream()
                .filter(product -> isShopActive(product.getShop()))
                .toList();
    }

    // =========================================
    // PUBLIC HOMEPAGE METHODS
    // =========================================

    // Get featured products for SaleBuy homepage
    public List<Product> getFeaturedProducts() {

        return productRepository.findFeaturedProducts();
    }

    // Get all active products for SaleBuy homepage
    public List<Product> getPublicProducts() {

        return productRepository.findPublicProducts();
    }

    // =========================================
    // DELETE PRODUCT
    // =========================================

    // Delete an existing product
    public boolean deleteProduct(Long productId) {

        Optional<Product> productOptional =
                productRepository.findById(productId);

        if (productOptional.isEmpty()) {
            return false;
        }

        Product product = productOptional.get();

        if (!isShopActive(product.getShop())) {
            return false;
        }

        productRepository.delete(product);

        return true;
    }
}
