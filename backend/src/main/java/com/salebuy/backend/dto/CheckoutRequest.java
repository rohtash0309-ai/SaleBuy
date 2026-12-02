
package com.salebuy.backend.dto;

import java.time.LocalDateTime;
import java.util.List;

public class CheckoutRequest {

    private String couponCode;

    // CASHFREE or COD
    private String paymentMethod;

    private List<ShopFulfillmentOption> shopOptions;

    public CheckoutRequest() {
    }

    // Coupon Code
    public String getCouponCode() {
        return couponCode;
    }

    public void setCouponCode(String couponCode) {
        this.couponCode = couponCode;
    }

    // Payment Method
    public String getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    // Shop Fulfillment Options
    public List<ShopFulfillmentOption> getShopOptions() {
        return shopOptions;
    }

    public void setShopOptions(List<ShopFulfillmentOption> shopOptions) {
        this.shopOptions = shopOptions;
    }

    // Individual Shop Fulfillment Details
    public static class ShopFulfillmentOption {

        private Long shopId;

        // DELIVERY or PICKUP
        private String fulfillmentType;

        private String deliveryAddress;

        private LocalDateTime pickupTime;

        public ShopFulfillmentOption() {
        }

        public Long getShopId() {
            return shopId;
        }

        public void setShopId(Long shopId) {
            this.shopId = shopId;
        }

        public String getFulfillmentType() {
            return fulfillmentType;
        }

        public void setFulfillmentType(String fulfillmentType) {
            this.fulfillmentType = fulfillmentType;
        }

        public String getDeliveryAddress() {
            return deliveryAddress;
        }

        public void setDeliveryAddress(String deliveryAddress) {
            this.deliveryAddress = deliveryAddress;
        }

        public LocalDateTime getPickupTime() {
            return pickupTime;
        }

        public void setPickupTime(LocalDateTime pickupTime) {
            this.pickupTime = pickupTime;
        }
    }
}
