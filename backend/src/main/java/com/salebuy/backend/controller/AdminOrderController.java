
package com.salebuy.backend.controller;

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
@RequestMapping("/api/admin/orders")
public class AdminOrderController {

    private final OrderRepository orderRepository;
    private final OrderService orderService;

    public AdminOrderController(
            OrderRepository orderRepository,
            OrderService orderService) {

        this.orderRepository = orderRepository;
        this.orderService = orderService;
    }

    // Check logged-in admin
    private boolean isAdmin(Authentication authentication) {

        if (authentication == null ||
                !(authentication.getPrincipal() instanceof User user)) {
            return false;
        }

        return user.getRole() == Role.ADMIN && user.isActive();
    }

    // GET ALL ORDERS
    @GetMapping
    public ResponseEntity<?> getAllOrders(
            Authentication authentication) {

        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(
                    Map.of("message", "Only active admins can view orders.")
            );
        }

        List<Order> orders =
                orderRepository.findAllOrdersForAdmin();

        return ResponseEntity.ok(orders);
    }

    // GET SINGLE ORDER
    @GetMapping("/{orderId}")
    public ResponseEntity<?> getOrderById(
            @PathVariable Long orderId,
            Authentication authentication) {

        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(
                    Map.of("message", "Only active admins can view orders.")
            );
        }

        return orderRepository.findById(orderId)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // ADMIN UPDATE ORDER STATUS
    @PutMapping("/{orderId}/status")
    public ResponseEntity<?> updateOrderStatus(
            @PathVariable Long orderId,
            @RequestBody Map<String, String> request,
            Authentication authentication) {

        if (!isAdmin(authentication)) {
            return ResponseEntity.status(403).body(
                    Map.of("message", "Only active admins can update orders.")
            );
        }

        String status = request.get("status");

        if (status == null || status.isBlank()) {
            return ResponseEntity.badRequest().body(
                    Map.of("message", "Status is required.")
            );
        }

        Order order = orderRepository.findById(orderId)
                .orElse(null);

        if (order == null) {
            return ResponseEntity.notFound().build();
        }

        String normalizedStatus = status.trim().toUpperCase();

        // Admin can manage orders up to READY_FOR_PICKUP.
       Set<String> allowedStatuses = Set.of(
    "PLACED",
    "CONFIRMED",
    "PREPARING",
    "READY_FOR_PICKUP",
    "SHIPPED",
    "CANCELLED"
);

        if (!allowedStatuses.contains(normalizedStatus)) {
            return ResponseEntity.badRequest().body(
                    Map.of(
                            "message",
                            "Invalid status. Delivery completion must be handled through OTP verification."
                    )
            );
        }

        // Do not cancel an already delivered or completed order.
        String currentStatus =
                order.getStatus() == null
                        ? ""
                        : order.getStatus().toUpperCase();

        if ("DELIVERED".equals(currentStatus)
                || "COMPLETED".equals(currentStatus)) {

            return ResponseEntity.badRequest().body(
                    Map.of("message", "This order is already completed.")
            );
        }

        // Update order
        return orderService.updateOrderStatus(
                        orderId,
                        normalizedStatus
                )
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
