
package com.salebuy.backend.service;

import com.salebuy.backend.entity.Cart;
import com.salebuy.backend.entity.Product;
import com.salebuy.backend.entity.Shop;
import com.salebuy.backend.entity.User;
import com.salebuy.backend.repository.CartRepository;
import com.salebuy.backend.repository.ProductRepository;
import com.salebuy.backend.repository.UserRepository;

import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class CartService {

    private final CartRepository cartRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;

    public CartService(
            CartRepository cartRepository,
            UserRepository userRepository,
            ProductRepository productRepository) {

        this.cartRepository = cartRepository;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
    }

    // Check whether product belongs to an active shop and seller
    private boolean isProductAvailable(Product product) {

        if (product == null || !product.isAvailable()) {
            return false;
        }

        Shop shop = product.getShop();

        if (shop == null || !shop.isActive()) {
            return false;
        }

        return shop.getSeller() == null
                || shop.getSeller().isActive();
    }

    // Add product to cart
    public Optional<Cart> addToCart(
            Long userId, Long productId, int quantity) {

        if (quantity <= 0) {
            return Optional.empty();
        }

        Optional<User> userOptional =
                userRepository.findById(userId);

        Optional<Product> productOptional =
                productRepository.findById(productId);

        if (userOptional.isEmpty() || productOptional.isEmpty()) {
            return Optional.empty();
        }

        User user = userOptional.get();
        Product product = productOptional.get();

        if (!user.isActive()
                || !isProductAvailable(product)
                || product.getStock() < quantity) {
            return Optional.empty();
        }

        Optional<Cart> existingCart =
                cartRepository.findByUserAndProduct(user, product);

        if (existingCart.isPresent()) {

            Cart cart = existingCart.get();

            int newQuantity = cart.getQuantity() + quantity;

            if (newQuantity > product.getStock()) {
                return Optional.empty();
            }

            cart.setQuantity(newQuantity);

            return Optional.of(cartRepository.save(cart));
        }

        Cart cart = new Cart();

        cart.setUser(user);
        cart.setProduct(product);
        cart.setQuantity(quantity);

        return Optional.of(cartRepository.save(cart));
    }

    // Get cart items belonging to active products only
    public List<Cart> getCartByUser(Long userId) {

        Optional<User> userOptional =
                userRepository.findById(userId);

        if (userOptional.isEmpty()
                || !userOptional.get().isActive()) {
            return List.of();
        }

        return cartRepository.findByUser(userOptional.get())
                .stream()
                .filter(cart ->
                        isProductAvailable(cart.getProduct()))
                .toList();
    }

    // Update cart quantity
    public Optional<Cart> updateQuantity(
            Long cartId, int quantity) {

        if (quantity <= 0) {
            return Optional.empty();
        }

        Optional<Cart> cartOptional =
                cartRepository.findById(cartId);

        if (cartOptional.isEmpty()) {
            return Optional.empty();
        }

        Cart cart = cartOptional.get();

        Product product = cart.getProduct();

        if (!cart.getUser().isActive()
                || !isProductAvailable(product)
                || quantity > product.getStock()) {
            return Optional.empty();
        }

        cart.setQuantity(quantity);

        return Optional.of(cartRepository.save(cart));
    }

    // Remove product from cart
    public boolean removeFromCart(Long cartId) {

        Optional<Cart> cartOptional =
                cartRepository.findById(cartId);

        if (cartOptional.isEmpty()) {
            return false;
        }

        cartRepository.delete(cartOptional.get());

        return true;
    }
}
