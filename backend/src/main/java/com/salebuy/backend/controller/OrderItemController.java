package com.salebuy.backend.controller;

import com.salebuy.backend.entity.Order;
import com.salebuy.backend.entity.OrderItem;
import com.salebuy.backend.repository.OrderRepository;
import com.salebuy.backend.service.OrderItemService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/order-items")
public class OrderItemController {

    private final OrderItemService orderItemService;
    private final OrderRepository orderRepository;

    public OrderItemController(OrderItemService orderItemService,
                               OrderRepository orderRepository) {
        this.orderItemService = orderItemService;
        this.orderRepository = orderRepository;
    }

    @PostMapping
    public ResponseEntity<OrderItem> createOrderItem(
            @RequestBody OrderItem orderItem) {

        OrderItem savedItem = orderItemService.createOrderItem(orderItem);

        return ResponseEntity.ok(savedItem);
    }

    @GetMapping("/order/{orderId}")
    public ResponseEntity<List<OrderItem>> getItemsByOrder(
            @PathVariable Long orderId) {

        return orderRepository.findById(orderId)
                .map(order -> ResponseEntity.ok(
                        orderItemService.getItemsByOrder(order)
                ))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}