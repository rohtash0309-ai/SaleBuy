
package com.salebuy.backend.controller;
import com.salebuy.backend.dto.SellerOrderResponse;
import com.salebuy.backend.dto.CheckoutRequest;
import com.salebuy.backend.entity.Order;
import com.salebuy.backend.entity.User;
import com.salebuy.backend.entity.Role;
import com.salebuy.backend.repository.OrderRepository;
import com.salebuy.backend.service.OrderService;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;
    private final OrderRepository orderRepository;

    public OrderController(
            OrderService orderService,
            OrderRepository orderRepository) {

        this.orderService = orderService;
        this.orderRepository = orderRepository;
    }

    // GET TOTAL ORDERS COUNT
    @GetMapping("/count")
    public ResponseEntity<Map<String, Long>> getTotalOrders() {

        long totalOrders = orderRepository.count();

        return ResponseEntity.ok(
                Map.of("totalOrders", totalOrders)
        );
    }

    // GET TOTAL REVENUE
    @GetMapping("/revenue")
    public ResponseEntity<Map<String, Double>> getTotalRevenue() {

        Double totalRevenue =
                orderRepository.calculateRevenueByStatus("DELIVERED");

        return ResponseEntity.ok(
                Map.of("totalRevenue", totalRevenue)
        );
    }

    // PLACE SEPARATE ORDERS FOR EACH SHOP
    @PostMapping("/place/{userId}")
    public ResponseEntity<?> placeOrder(
            @PathVariable Long userId,
            @RequestBody CheckoutRequest request,
            Authentication authentication) {

        if (authentication == null ||
                !(authentication.getPrincipal() instanceof User loggedInUser)) {

            return ResponseEntity.status(401).body(
                    Map.of("message", "Please login first.")
            );
        }

        if (loggedInUser.getRole() != Role.CUSTOMER ||
                !loggedInUser.isActive() ||
                !loggedInUser.getId().equals(userId)) {

            return ResponseEntity.status(403).body(
                    Map.of("message", "You cannot place orders for another customer.")
            );
        }

        try {

            List<Order> orders =
                    orderService.placeOrders(userId, request);

            return ResponseEntity.ok(orders);

        } catch (RuntimeException e) {

            return ResponseEntity.badRequest().body(
                    Map.of("message", e.getMessage())
            );
        }
    }

    // GET CUSTOMER ORDERS
    @GetMapping("/user/{userId}")
    public ResponseEntity<?> getOrders(
            @PathVariable Long userId,
            Authentication authentication) {

        if (authentication == null ||
                !(authentication.getPrincipal() instanceof User loggedInUser)) {

            return ResponseEntity.status(401).body(
                    Map.of("message", "Please login first.")
            );
        }

        if (loggedInUser.getRole() != Role.CUSTOMER ||
                !loggedInUser.getId().equals(userId)) {

            return ResponseEntity.status(403).body(
                    Map.of("message", "You cannot view another customer's orders.")
            );
        }

        return ResponseEntity.ok(
                orderService.getOrdersByUser(userId)
        );
    }

    // GET SELLER ORDERS
    @GetMapping("/seller/{sellerId}")
    public ResponseEntity<?> getSellerOrders(
            @PathVariable Long sellerId,
            Authentication authentication) {

        if (authentication == null ||
                !(authentication.getPrincipal() instanceof User loggedInUser)) {

            return ResponseEntity.status(401).body(
                    Map.of("message", "Please login first.")
            );
        }

        if (loggedInUser.getRole() != Role.SELLER ||
                !loggedInUser.isActive() ||
                !loggedInUser.getId().equals(sellerId)) {

            return ResponseEntity.status(403).body(
                    Map.of("message", "You cannot view another seller's orders.")
            );
        }

        return ResponseEntity.ok(
                orderService.getOrdersBySeller(sellerId)
        );
    }

    // UPDATE ORDER STATUS
    @PutMapping("/{orderId}/status")
    public ResponseEntity<?> updateOrderStatus(
            @PathVariable Long orderId,
            @RequestParam String status,
            Authentication authentication) {

        if (authentication == null ||
                !(authentication.getPrincipal() instanceof User loggedInUser)) {

            return ResponseEntity.status(401).body(
                    Map.of("message", "Please login first.")
            );
        }

        if (loggedInUser.getRole() != Role.SELLER ||
                !loggedInUser.isActive()) {

            return ResponseEntity.status(403).body(
                    Map.of("message", "Only active sellers can update orders.")
            );
        }

        if (status == null || status.isBlank()) {

            return ResponseEntity.badRequest().body(
                    Map.of("message", "Order status is required.")
            );
        }

        Order order = orderRepository.findById(orderId)
                .orElse(null);

        if (order == null) {
            return ResponseEntity.notFound().build();
        }

        // Verify that this order belongs to the logged-in seller
        if (order.getShop() == null ||
                order.getShop().getSeller() == null ||
                !order.getShop().getSeller().getId()
                        .equals(loggedInUser.getId())) {

            return ResponseEntity.status(403).body(
                    Map.of("message", "You cannot update another shop's order.")
            );
        }

        String normalizedStatus = status.trim().toUpperCase();

        Set<String> allowedStatuses = Set.of(
                "PLACED",
                "CONFIRMED",
                "PREPARING",
                "READY_FOR_PICKUP",
                "OUT_FOR_DELIVERY",
                "DELIVERED",
                "CANCELLED"
        );

        if (!allowedStatuses.contains(normalizedStatus)) {

            return ResponseEntity.badRequest().body(
                    Map.of("message", "Invalid order status.")
            );
        }

        String fulfillmentType = order.getFulfillmentType();

        // Prevent incorrect fulfillment status
        if ("PICKUP".equalsIgnoreCase(fulfillmentType)
                && ("OUT_FOR_DELIVERY".equals(normalizedStatus)
                || "DELIVERED".equals(normalizedStatus))) {

            return ResponseEntity.badRequest().body(
                    Map.of("message", "This is a pickup order.")
            );
        }

        

        // Pickup completion requires pickup-code verification.
        if ("PICKUP".equalsIgnoreCase(fulfillmentType)
                && "COMPLETED".equals(normalizedStatus)) {

            return ResponseEntity.badRequest().body(
                    Map.of("message", "Use pickup-code verification to complete this order.")
            );
        }

      return orderService.updateOrderStatus(orderId, normalizedStatus)
        .<ResponseEntity<?>>map(updatedOrder ->
                ResponseEntity.ok(toSellerOrderResponse(updatedOrder)))
        .orElseGet(() -> ResponseEntity.notFound().build());

    }


// ADMIN UPDATE ORDER STATUS
@PutMapping("/admin/{orderId}/status")
public ResponseEntity<?> adminUpdateOrderStatus(
        @PathVariable Long orderId,
        @RequestParam String status,
        Authentication authentication) {

    if (authentication == null ||
            !(authentication.getPrincipal() instanceof User loggedInUser)) {

        return ResponseEntity.status(401).body(
                Map.of("message", "Please login first.")
        );
    }

    if (loggedInUser.getRole() != Role.ADMIN ||
            !loggedInUser.isActive()) {

        return ResponseEntity.status(403).body(
                Map.of("message", "Only active admins can update admin-managed orders.")
        );
    }

    if (status == null || status.isBlank()) {
        return ResponseEntity.badRequest().body(
                Map.of("message", "Order status is required.")
        );
    }

    Order order = orderRepository.findById(orderId).orElse(null);

    if (order == null) {
        return ResponseEntity.notFound().build();
    }

    // This endpoint is only for admin-managed shops.
    if (order.getShop() == null ||
            order.getShop().getSeller() != null) {

        return ResponseEntity.badRequest().body(
                Map.of("message", "This endpoint is only for admin-managed shop orders.")
        );
    }

    String normalizedStatus = status.trim().toUpperCase();

    if (!Set.of(
            "PLACED",
            "CONFIRMED",
            "PREPARING",
            "READY_FOR_PICKUP",
            "CANCELLED"
    ).contains(normalizedStatus)) {

        return ResponseEntity.badRequest().body(
                Map.of("message", "Invalid admin order status.")
        );
    }

    if (!"DELIVERY".equalsIgnoreCase(order.getFulfillmentType())
            && "READY_FOR_PICKUP".equals(normalizedStatus)) {

        return ResponseEntity.badRequest().body(
                Map.of("message", "This is not a delivery order.")
        );
    }

    return orderService.updateOrderStatus(orderId, normalizedStatus)
            .<ResponseEntity<?>>map(updatedOrder ->
                    ResponseEntity.ok(toSellerOrderResponse(updatedOrder)))
            .orElseGet(() -> ResponseEntity.notFound().build());
}



    // VERIFY CUSTOMER PICKUP CODE
    @PostMapping("/{orderId}/verify-pickup")
    public ResponseEntity<?> verifyPickup(
            @PathVariable Long orderId,
            @RequestBody Map<String, String> request,
            Authentication authentication) {

        if (authentication == null ||
                !(authentication.getPrincipal() instanceof User loggedInUser)) {

            return ResponseEntity.status(401).body(
                    Map.of("message", "Please login first.")
            );
        }

        if (loggedInUser.getRole() != Role.SELLER
                || !loggedInUser.isActive()) {

            return ResponseEntity.status(403).body(
                    Map.of("message", "Only active sellers can verify pickup.")
            );
        }

        Order order = orderRepository.findById(orderId).orElse(null);

        if (order == null) {
            return ResponseEntity.notFound().build();
        }

        if (order.getShop() == null
                || order.getShop().getSeller() == null
                || !order.getShop().getSeller().getId()
                        .equals(loggedInUser.getId())) {

            return ResponseEntity.status(403).body(
                    Map.of("message", "You cannot verify another shop's order.")
            );
        }

        try {
            String code = request.get("pickupCode");

            Order completedOrder =
                    orderService.verifyPickupCode(orderId, code)
                            .orElseThrow(() ->
                                    new RuntimeException("Order not found."));

           return ResponseEntity.ok(
        toSellerOrderResponse(completedOrder)
);

        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", e.getMessage())
            );
        }
    }


    // Convert Order to a safe seller response
    private SellerOrderResponse toSellerOrderResponse(Order order) {

        return new SellerOrderResponse(
                order.getId(),
                order.getTotalAmount(),
                order.getStatus(),
                order.getOrderDate(),
                order.getFulfillmentType(),
                order.getDeliveryAddress(),
                order.getPickupTime()
        );
    }


    // CUSTOMER CAN VIEW THEIR OWN PICKUP CODE
    @GetMapping("/{orderId}/pickup-code")
    public ResponseEntity<?> getPickupCode(
            @PathVariable Long orderId,
            Authentication authentication) {

        if (authentication == null ||
                !(authentication.getPrincipal() instanceof User loggedInUser)) {

            return ResponseEntity.status(401).body(
                    Map.of("message", "Please login first.")
            );
        }

        if (loggedInUser.getRole() != Role.CUSTOMER
                || !loggedInUser.isActive()) {

            return ResponseEntity.status(403).body(
                    Map.of("message", "Only active customers can view pickup codes.")
            );
        }

        Order order = orderRepository.findById(orderId)
                .orElse(null);

        if (order == null) {
            return ResponseEntity.notFound().build();
        }

        if (order.getUser() == null ||
                !order.getUser().getId().equals(loggedInUser.getId())) {

            return ResponseEntity.status(403).body(
                    Map.of("message", "You cannot view another customer's pickup code.")
            );
        }

        if (!"PICKUP".equalsIgnoreCase(order.getFulfillmentType())) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "This is not a pickup order.")
            );
        }

        if (order.getPickupCode() == null) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "Pickup code is not available.")
            );
        }

        return ResponseEntity.ok(
                Map.of("pickupCode", order.getPickupCode())
        );
    }



}
