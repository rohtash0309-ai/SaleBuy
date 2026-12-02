
package com.salebuy.backend.controller;

import com.salebuy.backend.repository.OrderRepository;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Year;
import java.util.*;

@RestController
@RequestMapping("/api/admin/analytics")
public class AdminAnalyticsController {

    private final OrderRepository orderRepository;

    public AdminAnalyticsController(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    // MONTHLY SALES ANALYTICS
    @GetMapping("/monthly-sales")
    public ResponseEntity<?> getMonthlySales(
            @RequestParam(required = false) Integer year) {

        int selectedYear = year != null ? year : Year.now().getValue();

        List<Object[]> results =
                orderRepository.getMonthlySales(selectedYear);

        String[] monthNames = {
                "January", "February", "March",
                "April", "May", "June",
                "July", "August", "September",
                "October", "November", "December"
        };

        List<Map<String, Object>> monthlySales = new ArrayList<>();

        double yearlyRevenue = 0.0;
        double highestRevenue = 0.0;
        String bestMonth = "N/A";

        // Initialize all 12 months
        for (int i = 0; i < 12; i++) {
            Map<String, Object> month = new LinkedHashMap<>();
            month.put("month", monthNames[i]);
            month.put("revenue", 0.0);
            monthlySales.add(month);
        }

        // Fill actual database revenue
        for (Object[] row : results) {
            int monthNumber = ((Number) row[0]).intValue();
            double revenue = ((Number) row[1]).doubleValue();

            if (monthNumber >= 1 && monthNumber <= 12) {
                monthlySales.get(monthNumber - 1)
                        .put("revenue", revenue);
            }
        }

        // Calculate yearly revenue and best month
        for (Map<String, Object> month : monthlySales) {
            double revenue = ((Number) month.get("revenue")).doubleValue();

            yearlyRevenue += revenue;

            if (revenue > highestRevenue) {
                highestRevenue = revenue;
                bestMonth = (String) month.get("month");
            }
        }

        // Count delivered orders
        long deliveredOrders =
                orderRepository.countDeliveredOrdersByYear(selectedYear);

        // Prepare response
        Map<String, Object> response = new LinkedHashMap<>();

        response.put("year", selectedYear);
        response.put("monthlySales", monthlySales);
        response.put("yearlyRevenue", yearlyRevenue);
        response.put("bestMonth", bestMonth);
        response.put("deliveredOrders", deliveredOrders);

        // ORDER STATUS DISTRIBUTION
List<Object[]> statusResults =
        orderRepository.getOrderStatusCountsByYear(selectedYear);

Map<String, Long> orderStatusCounts = new LinkedHashMap<>();

String[] statuses = {
    "PLACED", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"
};

// Initialize all statuses with zero
for (String status : statuses) {
    orderStatusCounts.put(status, 0L);
}

// Fill actual counts
for (Object[] row : statusResults) {
    String status = (String) row[0];
    long count = ((Number) row[1]).longValue();

    orderStatusCounts.put(status, count);
}

response.put("orderStatusCounts", orderStatusCounts);

// ORDER COMPLETION ANALYTICS
long totalOrders = 0;

for (long count : orderStatusCounts.values()) {
    totalOrders += count;
}

long pendingOrders =
        orderStatusCounts.get("PLACED")
        + orderStatusCounts.get("CONFIRMED")
        + orderStatusCounts.get("SHIPPED");

long cancelledCount = orderStatusCounts.get("CANCELLED");
long completedCount = orderStatusCounts.get("DELIVERED");

double completionRate = totalOrders == 0
        ? 0.0
        : (completedCount * 100.0) / totalOrders;

double cancellationRate = totalOrders == 0
        ? 0.0
        : (cancelledCount * 100.0) / totalOrders;

response.put("totalOrders", totalOrders);
response.put("pendingOrders", pendingOrders);
response.put("completionRate", Math.round(completionRate * 100.0) / 100.0);
response.put("cancellationRate", Math.round(cancellationRate * 100.0) / 100.0);

        return ResponseEntity.ok(response);
    }
}
