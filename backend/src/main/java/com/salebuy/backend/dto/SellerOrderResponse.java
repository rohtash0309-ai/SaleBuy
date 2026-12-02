
package com.salebuy.backend.dto;

import java.time.LocalDateTime;

public class SellerOrderResponse {

    private Long id;
    private double totalAmount;
    private String status;
    private LocalDateTime orderDate;
    private String fulfillmentType;
    private String deliveryAddress;
    private LocalDateTime pickupTime;

    public SellerOrderResponse() {
    }

    public SellerOrderResponse(
            Long id,
            double totalAmount,
            String status,
            LocalDateTime orderDate,
            String fulfillmentType,
            String deliveryAddress,
            LocalDateTime pickupTime) {

        this.id = id;
        this.totalAmount = totalAmount;
        this.status = status;
        this.orderDate = orderDate;
        this.fulfillmentType = fulfillmentType;
        this.deliveryAddress = deliveryAddress;
        this.pickupTime = pickupTime;
    }

    public Long getId() {
        return id;
    }

    public double getTotalAmount() {
        return totalAmount;
    }

    public String getStatus() {
        return status;
    }

    public LocalDateTime getOrderDate() {
        return orderDate;
    }

    public String getFulfillmentType() {
        return fulfillmentType;
    }

    public String getDeliveryAddress() {
        return deliveryAddress;
    }

    public LocalDateTime getPickupTime() {
        return pickupTime;
    }
}
