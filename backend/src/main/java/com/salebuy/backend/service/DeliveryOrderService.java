
package com.salebuy.backend.service;

import com.salebuy.backend.entity.*;
import com.salebuy.backend.repository.*;



import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;


import java.security.SecureRandom;
import java.util.*;

@Service
public class DeliveryOrderService {
private final OrderRepository orderRepository;
private final DeliveryPartnerRepository deliveryPartnerRepository;
private final DeliveryAssignmentRepository assignmentRepository;
private final DeliveryLocationRepository deliveryLocationRepository;
private final PaymentOrderRepository paymentOrderRepository;

    private final SecureRandom secureRandom = new SecureRandom();

    // Constructor - all four repositories are injected
   public DeliveryOrderService(
        OrderRepository orderRepository,
        DeliveryPartnerRepository deliveryPartnerRepository,
        DeliveryAssignmentRepository assignmentRepository,
        DeliveryLocationRepository deliveryLocationRepository,
        PaymentOrderRepository paymentOrderRepository) {

    this.orderRepository = orderRepository;
    this.deliveryPartnerRepository = deliveryPartnerRepository;
    this.assignmentRepository = assignmentRepository;
    this.deliveryLocationRepository = deliveryLocationRepository;
    this.paymentOrderRepository = paymentOrderRepository;
}

    // Find available delivery orders near partner
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getNearbyOrders(
            Long userId,
            double latitude,
            double longitude) {

        DeliveryPartner partner =
                deliveryPartnerRepository.findByUserId(userId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Delivery partner profile not found."));

        if (!partner.getUser().isActive()
                || !partner.isVerified()
                || !partner.isAvailable()) {
            throw new RuntimeException(
                    "You must be active, verified and online.");
        }

        if (!validCoordinates(latitude, longitude)) {
            throw new RuntimeException("Invalid location coordinates.");
        }

        List<Order> orders =
                orderRepository.findByStatusIgnoreCaseAndFulfillmentTypeIgnoreCase(
                        "READY_FOR_PICKUP",
                        "DELIVERY"
                );

        List<Map<String, Object>> result = new ArrayList<>();

        for (Order order : orders) {

            Shop shop = order.getShop();

            if (shop == null
                    || !shop.isActive()
                    || shop.getLatitude() == null
                    || shop.getLongitude() == null) {
                continue;
            }

            if (assignmentRepository.findByOrder(order).isPresent()) {
                continue;
            }

            double distance = calculateDistance(
                    latitude,
                    longitude,
                    shop.getLatitude(),
                    shop.getLongitude()
            );

            if (distance > 5) {
                continue;
            }

            Map<String, Object> item = new LinkedHashMap<>();

            item.put("orderId", order.getId());
            item.put("shopName", shop.getShopName());
            item.put("shopAddress", shop.getAddress());
            item.put("shopCity", shop.getCity());
            item.put("shopLatitude", shop.getLatitude());
            item.put("shopLongitude", shop.getLongitude());

            // Customer's full address is hidden before acceptance
            item.put("deliveryArea",
                    "Customer address shared after acceptance");

            item.put("distanceKm",
                    Math.round(distance * 100.0) / 100.0);

            item.put("totalAmount", order.getTotalAmount());

            result.add(item);
        }

        result.sort(Comparator.comparingDouble(
                item -> ((Number) item.get("distanceKm")).doubleValue()
        ));

        return result;
    }

    // Accept a delivery order
    @Transactional
    public Map<String, Object> acceptOrder(
            Long userId,
            Long orderId) {

        DeliveryPartner partner =
                deliveryPartnerRepository.findByUserId(userId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Delivery partner profile not found."));

        if (!partner.getUser().isActive()
                || !partner.isVerified()
                || !partner.isAvailable()) {
            throw new RuntimeException(
                    "You must be active, verified and online.");
        }

        // Lock order to prevent simultaneous acceptance
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() ->
                        new RuntimeException("Order not found."));

        if (!"READY_FOR_PICKUP".equalsIgnoreCase(order.getStatus())) {
            throw new RuntimeException(
                    "This order is not ready for pickup.");
        }

        if (!"DELIVERY".equalsIgnoreCase(order.getFulfillmentType())) {
            throw new RuntimeException(
                    "This order is not a delivery order.");
        }

        if (assignmentRepository.findByOrder(order).isPresent()) {
            throw new RuntimeException(
                    "This order has already been accepted.");
        }

        String pickupOtp = generateOtp();
        String deliveryOtp = generateOtp();

        DeliveryAssignment assignment = new DeliveryAssignment();

        assignment.setOrder(order);
        assignment.setDeliveryPartner(partner);
        assignment.setStatus("ASSIGNED");
        assignment.setPickupOtp(pickupOtp);
        assignment.setDeliveryOtp(deliveryOtp);

        DeliveryAssignment savedAssignment =
                assignmentRepository.saveAndFlush(assignment);

        Map<String, Object> response = new LinkedHashMap<>();

        response.put("message", "Order accepted successfully.");
        response.put("assignmentId", savedAssignment.getId());
        response.put("orderId", order.getId());
        response.put("shopName", order.getShop().getShopName());
        response.put("shopAddress", order.getShop().getAddress());
        response.put("status", savedAssignment.getStatus());

        return response;
    }

    // Get orders assigned to logged-in delivery partner
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getMyDeliveryOrders(Long userId) {

        DeliveryPartner partner =
                deliveryPartnerRepository.findByUserId(userId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Delivery partner profile not found."));

        if (!partner.getUser().isActive()
                || !partner.isVerified()) {
            throw new RuntimeException(
                    "Your delivery partner account is not active or verified.");
        }

        List<DeliveryAssignment> assignments =
                assignmentRepository
                        .findByDeliveryPartnerOrderByAssignedAtDesc(partner);

        List<Map<String, Object>> result = new ArrayList<>();

        for (DeliveryAssignment assignment : assignments) {

            Order order = assignment.getOrder();
            Shop shop = order.getShop();

            Map<String, Object> item = new LinkedHashMap<>();

            item.put("assignmentId", assignment.getId());
            item.put("orderId", order.getId());

            item.put("shopName",
                    shop != null ? shop.getShopName() : null);

            item.put("shopAddress",
                    shop != null ? shop.getAddress() : null);

            item.put("deliveryAddress", order.getDeliveryAddress());
            item.put("totalAmount", order.getTotalAmount());
            item.put("orderStatus", order.getStatus());

            item.put("assignmentStatus", assignment.getStatus());

            item.put("orderPaymentStatus", order.getPaymentStatus());

Optional<PaymentOrder> paymentLink =
        paymentOrderRepository.findByOrder(order);

String paymentMethod = paymentLink
        .map(link -> link.getPayment())
        .map(payment -> payment.getPaymentMethod())
        .orElse("UNKNOWN");

item.put("paymentMethod", paymentMethod);

            item.put("assignedAt", assignment.getAssignedAt());
            item.put("pickedUpAt", assignment.getPickedUpAt());
            item.put("deliveredAt", assignment.getDeliveredAt());

            result.add(item);
        }

        return result;
    }

    // Verify pickup OTP
    @Transactional
    public Map<String, Object> verifyPickupOtp(
            Long userId,
            Long orderId,
            String enteredOtp) {

        DeliveryPartner partner =
                deliveryPartnerRepository.findByUserId(userId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Delivery partner profile not found."));

        if (!partner.getUser().isActive()
                || !partner.isVerified()) {
            throw new RuntimeException(
                    "Your delivery partner account is not active or verified.");
        }

        DeliveryAssignment assignment =
                assignmentRepository.findByOrderId(orderId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Delivery assignment not found."));

        if (!assignment.getDeliveryPartner().getId()
                .equals(partner.getId())) {
            throw new RuntimeException(
                    "You are not assigned to this order.");
        }

        if (!"ASSIGNED".equalsIgnoreCase(assignment.getStatus())) {
            throw new RuntimeException(
                    "This order is not waiting for pickup.");
        }

        if (enteredOtp == null
                || !enteredOtp.matches("\\d{6}")
                || !enteredOtp.equals(assignment.getPickupOtp())) {
            throw new RuntimeException("Invalid pickup OTP.");
        }

        Order order = assignment.getOrder();

        if (!"READY_FOR_PICKUP".equalsIgnoreCase(order.getStatus())) {
            throw new RuntimeException("Order is not ready for pickup.");
        }

        assignment.setStatus("PICKED_UP");
        assignment.setPickedUpAt(java.time.LocalDateTime.now());

        order.setStatus("OUT_FOR_DELIVERY");

        assignmentRepository.save(assignment);
        orderRepository.save(order);

        Map<String, Object> response = new LinkedHashMap<>();

        response.put("message", "Pickup verified successfully.");
        response.put("orderId", order.getId());
        response.put("assignmentStatus", assignment.getStatus());
        response.put("orderStatus", order.getStatus());

        return response;
    }

    // Verify delivery OTP
    @Transactional
    public Map<String, Object> verifyDeliveryOtp(
            Long userId,
            Long orderId,
            String enteredOtp) {

        DeliveryPartner partner =
                deliveryPartnerRepository.findByUserId(userId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Delivery partner profile not found."));

        if (!partner.getUser().isActive()
                || !partner.isVerified()) {
            throw new RuntimeException(
                    "Your delivery partner account is not active or verified.");
        }

        DeliveryAssignment assignment =
                assignmentRepository.findByOrderId(orderId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Delivery assignment not found."));

        if (!assignment.getDeliveryPartner().getId()
                .equals(partner.getId())) {
            throw new RuntimeException(
                    "You are not assigned to this order.");
        }

        if (!"PICKED_UP".equalsIgnoreCase(assignment.getStatus())) {
            throw new RuntimeException(
                    "Order must be picked up before delivery.");
        }

        if (enteredOtp == null
                || !enteredOtp.matches("\\d{6}")
                || !enteredOtp.equals(assignment.getDeliveryOtp())) {
            throw new RuntimeException("Invalid delivery OTP.");
        }

        Order order = assignment.getOrder();

        if (!"OUT_FOR_DELIVERY".equalsIgnoreCase(order.getStatus())) {
            throw new RuntimeException("Order is not out for delivery.");
        }

        assignment.setStatus("DELIVERED");
        assignment.setDeliveredAt(java.time.LocalDateTime.now());

        order.setStatus("DELIVERED");

        assignmentRepository.save(assignment);
        orderRepository.save(order);

        Map<String, Object> response = new LinkedHashMap<>();

        response.put("message", "Order delivered successfully.");
        response.put("orderId", order.getId());
        response.put("assignmentStatus", assignment.getStatus());
        response.put("orderStatus", order.getStatus());

        return response;
    }


    // Confirm COD cash collected by the assigned delivery partner
    @Transactional
    public Map<String, Object> confirmCodCashCollected(
            Long userId,
            Long orderId) {

        DeliveryPartner partner =
                deliveryPartnerRepository.findByUserId(userId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Delivery partner profile not found."));

        if (!partner.getUser().isActive() || !partner.isVerified()) {
            throw new RuntimeException(
                    "Your delivery partner account is not active or verified.");
        }

        DeliveryAssignment assignment =
                assignmentRepository.findByOrderId(orderId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Delivery assignment not found."));

        if (!assignment.getDeliveryPartner().getId()
                .equals(partner.getId())) {
            throw new RuntimeException(
                    "You are not assigned to this order.");
        }

        if (!"DELIVERED".equalsIgnoreCase(assignment.getStatus())) {
            throw new RuntimeException(
                    "Verify delivery OTP before confirming cash collection.");
        }

        Order order = assignment.getOrder();

        if (!"DELIVERED".equalsIgnoreCase(order.getStatus())) {
            throw new RuntimeException("Order is not delivered.");
        }

        PaymentOrder paymentLink =
                paymentOrderRepository.findByOrder(order)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Payment record not found for this order."));

        Payment payment = paymentLink.getPayment();

        if (payment == null
                || !"COD".equalsIgnoreCase(payment.getPaymentMethod())) {
            throw new RuntimeException(
                    "This order is not a Cash on Delivery order.");
        }

        // Prevent duplicate confirmation.
        if ("SUCCESS".equalsIgnoreCase(order.getPaymentStatus())) {
            return Map.of(
                    "message", "Cash collection was already confirmed.",
                    "orderId", orderId,
                    "paymentStatus", "SUCCESS"
            );
        }

        if (!"PENDING".equalsIgnoreCase(order.getPaymentStatus())
                || !"PENDING".equalsIgnoreCase(payment.getPaymentStatus())) {
            throw new RuntimeException(
                    "This COD payment cannot be confirmed.");
        }

        // Confirm payment for this order only.
        order.setPaymentStatus("SUCCESS");
        orderRepository.save(order);

        // Check whether every order linked to this payment is paid.
        List<PaymentOrder> links =
                paymentOrderRepository.findByPayment(payment);

        boolean allOrdersPaid = !links.isEmpty();

        for (PaymentOrder link : links) {
            if (!"SUCCESS".equalsIgnoreCase(
                    link.getOrder().getPaymentStatus())) {
                allOrdersPaid = false;
                break;
            }
        }

        if (allOrdersPaid) {
            payment.setPaymentStatus("SUCCESS");
            payment.setPaidAt(java.time.LocalDateTime.now());
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", "COD cash collection confirmed successfully.");
        response.put("orderId", orderId);
        response.put("orderPaymentStatus", order.getPaymentStatus());
        response.put("overallPaymentStatus", payment.getPaymentStatus());

        return response;
    }

    // Get delivery partner's location for the order's customer

@Transactional(readOnly = true)
public Map<String, Object> getCustomerTracking(
        Long customerId,
        Long orderId) {

    Order order = orderRepository.findById(orderId)
            .orElseThrow(() ->
                    new RuntimeException("Order not found."));

    if (order.getUser() == null
            || !order.getUser().getId().equals(customerId)) {
        throw new RuntimeException(
                "You are not authorized to track this order.");
    }

    if (!"DELIVERY".equalsIgnoreCase(order.getFulfillmentType())) {
        throw new RuntimeException(
                "This order is not a delivery order.");
    }

    DeliveryAssignment assignment =
            assignmentRepository.findByOrderId(orderId)
                    .orElseThrow(() ->
                            new RuntimeException(
                                    "No delivery partner has accepted this order yet."));

    Map<String, Object> response = new LinkedHashMap<>();

    response.put("orderId", order.getId());
    response.put("orderStatus", order.getStatus());
    response.put("assignmentStatus", assignment.getStatus());

    // Delivery journey timestamps
    response.put("assignedAt", assignment.getAssignedAt());
    response.put("pickedUpAt", assignment.getPickedUpAt());
    response.put("deliveredAt", assignment.getDeliveredAt());

    // Shop location
    Shop shop = order.getShop();

    if (shop != null) {
        response.put("shopLatitude", shop.getLatitude());
        response.put("shopLongitude", shop.getLongitude());
        response.put("shopName", shop.getShopName());
    }

    // Return the latest saved partner location,
    // even after the order has been delivered.
    DeliveryLocation location =
            deliveryLocationRepository
                    .findByDeliveryPartner(
                            assignment.getDeliveryPartner())
                    .orElse(null);

    if (location != null) {
        response.put("latitude", location.getLatitude());
        response.put("longitude", location.getLongitude());
        response.put("locationUpdatedAt", location.getUpdatedAt());
    }

    if ("DELIVERED".equalsIgnoreCase(assignment.getStatus())) {
        response.put("message", "Your order has been delivered successfully.");
    } else if ("PICKED_UP".equalsIgnoreCase(assignment.getStatus())) {
        response.put("message", "Your order is out for delivery.");
    } else {
        response.put("message", "Your order is waiting for pickup.");
    }

    return response;
}


// Get pickup OTP for the shop owner
@Transactional(readOnly = true)
public Map<String, Object> getPickupOtpForSeller(
        Long sellerUserId,
        Long orderId) {

    DeliveryAssignment assignment =
            assignmentRepository.findByOrderId(orderId)
                    .orElseThrow(() ->
                            new RuntimeException(
                                    "Delivery assignment not found."));

    Order order = assignment.getOrder();

    if (order.getShop() == null
            || order.getShop().getSeller() == null
            || !order.getShop().getSeller().getId()
                    .equals(sellerUserId)) {
        throw new RuntimeException(
                "You are not authorized to view this pickup OTP.");
    }

    if (!"ASSIGNED".equalsIgnoreCase(assignment.getStatus())) {
        throw new RuntimeException(
                "Pickup OTP is no longer available.");
    }

    Map<String, Object> response = new LinkedHashMap<>();
    response.put("orderId", orderId);
    response.put("pickupOtp", assignment.getPickupOtp());

    return response;
}


// Get delivery OTP for the customer
@Transactional(readOnly = true)
public Map<String, Object> getDeliveryOtpForCustomer(
        Long customerId,
        Long orderId) {

    Order order = orderRepository.findById(orderId)
            .orElseThrow(() ->
                    new RuntimeException("Order not found."));

    if (order.getUser() == null
            || !order.getUser().getId().equals(customerId)) {
        throw new RuntimeException(
                "You are not authorized to view this delivery OTP.");
    }

    DeliveryAssignment assignment =
            assignmentRepository.findByOrderId(orderId)
                    .orElseThrow(() ->
                            new RuntimeException(
                                    "Delivery assignment not found."));

    if (!"PICKED_UP".equalsIgnoreCase(assignment.getStatus())) {
        throw new RuntimeException(
                "Delivery OTP will be available after pickup.");
    }

    Map<String, Object> response = new LinkedHashMap<>();
    response.put("orderId", orderId);
    response.put("deliveryOtp", assignment.getDeliveryOtp());

    return response;
}



    // Generate a random six-digit OTP
    private String generateOtp() {
        int otp = secureRandom.nextInt(900000) + 100000;
        return String.valueOf(otp);
    }

    // Save or update delivery partner's GPS location
    @Transactional
    public Map<String, Object> updatePartnerLocation(
            Long userId,
            double latitude,
            double longitude) {

        DeliveryPartner partner =
                deliveryPartnerRepository.findByUserId(userId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Delivery partner profile not found."));

        if (!partner.getUser().isActive()
                || !partner.isVerified()
                || !partner.isAvailable()) {
            throw new RuntimeException(
                    "You must be active, verified and online.");
        }

        if (!validCoordinates(latitude, longitude)) {
            throw new RuntimeException("Invalid GPS coordinates.");
        }

        DeliveryLocation location =
                deliveryLocationRepository
                        .findByDeliveryPartner(partner)
                        .orElseGet(DeliveryLocation::new);

        location.setDeliveryPartner(partner);
        location.setLatitude(latitude);
        location.setLongitude(longitude);
        location.setUpdatedAt(java.time.LocalDateTime.now());

        deliveryLocationRepository.save(location);

        Map<String, Object> response = new LinkedHashMap<>();

        response.put("message", "Location updated successfully.");
        response.put("latitude", latitude);
        response.put("longitude", longitude);
        response.put("updatedAt", location.getUpdatedAt());

        return response;
    }

    // Validate GPS coordinates
    private boolean validCoordinates(
            double latitude,
            double longitude) {

        return Double.isFinite(latitude)
                && Double.isFinite(longitude)
                && latitude >= -90 && latitude <= 90
                && longitude >= -180 && longitude <= 180;
    }

    // Haversine distance in kilometres
    private double calculateDistance(
            double lat1,
            double lon1,
            double lat2,
            double lon2) {

        double earthRadius = 6371;

        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);

        double a =
                Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1))
                * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);

        double c = 2 * Math.atan2(
                Math.sqrt(a),
                Math.sqrt(1 - a)
        );

        return earthRadius * c;
    }
}
