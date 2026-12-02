
package com.salebuy.backend.service;

import com.salebuy.backend.dto.SellerOrderResponse;
import com.salebuy.backend.dto.CheckoutRequest;
import com.salebuy.backend.entity.*;
import com.salebuy.backend.repository.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class OrderService {

    private final OrderRepository orderRepository;
    private final CartRepository cartRepository;
    private final UserRepository userRepository;
    private final OrderItemRepository orderItemRepository;
    private final ShopRepository shopRepository;
    private final ProductRepository productRepository;
    private final NotificationService notificationService;
    private final EmailService emailService;
    private final CouponService couponService;
    private final PaymentOrderRepository paymentOrderRepository;
    private final PaymentRepository paymentRepository;

    private final SecureRandom secureRandom = new SecureRandom();

    public OrderService(
            OrderRepository orderRepository,
            CartRepository cartRepository,
            UserRepository userRepository,
            OrderItemRepository orderItemRepository,
            ShopRepository shopRepository,
            ProductRepository productRepository,
            NotificationService notificationService,
            EmailService emailService,
            CouponService couponService,
            PaymentOrderRepository paymentOrderRepository,
            PaymentRepository paymentRepository
        ) {

        this.orderRepository = orderRepository;
        this.cartRepository = cartRepository;
        this.userRepository = userRepository;
        this.orderItemRepository = orderItemRepository;
        this.shopRepository = shopRepository;
        this.productRepository = productRepository;
        this.notificationService = notificationService;
        this.emailService = emailService;
        this.couponService = couponService;
        this.paymentOrderRepository = paymentOrderRepository;
        this.paymentRepository = paymentRepository;
    }

    private boolean isProductShopActive(Cart cart) {

        if (cart == null || cart.getProduct() == null) {
            return false;
        }

        Shop shop = cart.getProduct().getShop();

        if (shop == null || !shop.isActive()) {
            return false;
        }

        if (shop.getSeller() == null) {
            return true;
        }

        return shop.getSeller().isActive();
    }

    private String generatePickupCode() {

        int code = 100000 + secureRandom.nextInt(900000);

        return String.valueOf(code);
    }

    // =====================================================
    // COMMON CHECKOUT VALIDATION
    // =====================================================

    private User validateCustomer(Long userId) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new RuntimeException("Customer not found."));

        if (!user.isActive() || user.getRole() != Role.CUSTOMER) {
            throw new RuntimeException(
                    "Customer account is inactive or invalid.");
        }

        return user;
    }

    private List<Cart> getValidatedCart(User user) {

        List<Cart> cartItems = cartRepository.findByUser(user);

        if (cartItems.isEmpty()) {
            throw new RuntimeException("Your cart is empty.");
        }

        for (Cart cart : cartItems) {

            if (!isProductShopActive(cart)) {
                throw new RuntimeException(
                        "One or more shops are inactive. Please refresh your cart.");
            }

            Product product = cart.getProduct();

            if (!product.isAvailable()
                    || cart.getQuantity() <= 0
                    || cart.getQuantity() > product.getStock()) {

                throw new RuntimeException(
                        "Product is unavailable or stock is insufficient: "
                                + product.getProductName());
            }
        }

        return cartItems;
    }

    private Map<Long, List<Cart>> groupItemsByShop(List<Cart> cartItems) {

        Map<Long, List<Cart>> itemsByShop = new LinkedHashMap<>();

        for (Cart cart : cartItems) {

            Long shopId = cart.getProduct().getShop().getId();

            itemsByShop
                    .computeIfAbsent(shopId, key -> new ArrayList<>())
                    .add(cart);
        }

        return itemsByShop;
    }

    private Map<Long, CheckoutRequest.ShopFulfillmentOption>
    validateShopOptions(
            CheckoutRequest request,
            Map<Long, List<Cart>> itemsByShop) {

        List<CheckoutRequest.ShopFulfillmentOption> options =
                request.getShopOptions();

        if (options == null || options.size() != itemsByShop.size()) {
            throw new RuntimeException(
                    "Please select a delivery or pickup option for every shop.");
        }

        Map<Long, CheckoutRequest.ShopFulfillmentOption> optionMap =
                new HashMap<>();

        for (CheckoutRequest.ShopFulfillmentOption option : options) {

            if (option.getShopId() == null) {
                throw new RuntimeException("Invalid shop selection.");
            }

            if (optionMap.put(option.getShopId(), option) != null) {
                throw new RuntimeException(
                        "Duplicate fulfillment option for a shop.");
            }

            if (!itemsByShop.containsKey(option.getShopId())) {
                throw new RuntimeException(
                        "Selected shop does not match your cart.");
            }

            String type = option.getFulfillmentType();

            if (type == null
                    || (!type.equalsIgnoreCase("DELIVERY")
                    && !type.equalsIgnoreCase("PICKUP"))) {

                throw new RuntimeException(
                        "Fulfillment type must be DELIVERY or PICKUP.");
            }

            if ("DELIVERY".equalsIgnoreCase(type)) {

                if (option.getDeliveryAddress() == null
                        || option.getDeliveryAddress().isBlank()) {

                    throw new RuntimeException(
                            "Please enter a delivery address.");
                }

            } else {

                if (option.getPickupTime() == null
                        || !option.getPickupTime()
                        .isAfter(LocalDateTime.now())) {

                    throw new RuntimeException(
                            "Please select a future pickup time.");
                }
            }
        }

        return optionMap;
    }

    // =====================================================
    // CALCULATE CHECKOUT AMOUNTS
    // =====================================================

    private double calculateOriginalAmount(List<Cart> cartItems) {

        double amount = 0;

        for (Cart cart : cartItems) {
            amount += cart.getProduct().getPrice()
                    * cart.getQuantity();
        }

        return amount;
    }

    private double calculateDiscount(
            CheckoutRequest request,
            double originalAmount) {

        if (request.getCouponCode() == null
                || request.getCouponCode().isBlank()) {
            return 0;
        }

        Coupon coupon = couponService.validateCoupon(
                request.getCouponCode(),
                originalAmount);

        return couponService.calculateDiscount(
                coupon,
                originalAmount);
    }

    // =====================================================
    // CREATE SHOP-WISE ORDERS
    // =====================================================

    private List<Order> createShopOrders(
            User user,
            CheckoutRequest request,
            List<Cart> cartItems,
            Payment payment,
            boolean deductStock) {

        Map<Long, List<Cart>> itemsByShop =
                groupItemsByShop(cartItems);

        Map<Long, CheckoutRequest.ShopFulfillmentOption> optionMap =
                validateShopOptions(request, itemsByShop);

        double originalAmount = calculateOriginalAmount(cartItems);

        double totalDiscount =
                calculateDiscount(request, originalAmount);

        String appliedCouponCode =
                request.getCouponCode() == null
                        || request.getCouponCode().isBlank()
                        ? null
                        : request.getCouponCode().trim();

        Map<Long, Double> shopSubtotals = new LinkedHashMap<>();

        for (Map.Entry<Long, List<Cart>> entry : itemsByShop.entrySet()) {

            double subtotal = 0;

            for (Cart cart : entry.getValue()) {
                subtotal += cart.getProduct().getPrice()
                        * cart.getQuantity();
            }

            shopSubtotals.put(entry.getKey(), subtotal);
        }

        List<Order> createdOrders = new ArrayList<>();

        double allocatedDiscount = 0;

        int shopCount = shopSubtotals.size();
        int currentShop = 0;

        for (Map.Entry<Long, List<Cart>> entry : itemsByShop.entrySet()) {

            Long shopId = entry.getKey();

            List<Cart> shopCartItems = entry.getValue();

            Shop shop = shopRepository.findById(shopId)
                    .orElseThrow(() ->
                            new RuntimeException("Shop not found."));

            CheckoutRequest.ShopFulfillmentOption option =
                    optionMap.get(shopId);

            double shopOriginalAmount =
                    shopSubtotals.get(shopId);

            currentShop++;

            double shopDiscount;

            if (currentShop == shopCount) {

                shopDiscount =
                        totalDiscount - allocatedDiscount;

            } else if (totalDiscount > 0) {

                shopDiscount = Math.round(
                        (totalDiscount * shopOriginalAmount
                                / originalAmount) * 100.0
                ) / 100.0;

                allocatedDiscount += shopDiscount;

            } else {

                shopDiscount = 0;
            }

            Order order = new Order();

            order.setUser(user);
            order.setShop(shop);

            order.setOriginalAmount(shopOriginalAmount);
            order.setDiscountAmount(shopDiscount);
            order.setCouponCode(appliedCouponCode);

            order.setTotalAmount(
                    Math.max(0, shopOriginalAmount - shopDiscount)
            );

            // Online orders remain pending until verified.
            // COD orders are placed immediately.
            order.setStatus(
                    deductStock ? "PLACED" : "PAYMENT_PENDING"
            );

            order.setPaymentStatus(
                    deductStock ? "PENDING" : "PENDING"
            );

            order.setOrderDate(LocalDateTime.now());

            String fulfillmentType =
                    option.getFulfillmentType().toUpperCase();

            order.setFulfillmentType(fulfillmentType);

            if ("DELIVERY".equals(fulfillmentType)) {

                order.setDeliveryAddress(
                        option.getDeliveryAddress().trim()
                );

                order.setPickupCode(null);
                order.setPickupTime(null);

            } else {

                order.setDeliveryAddress(null);
                order.setPickupCode(generatePickupCode());
                order.setPickupTime(option.getPickupTime());
            }

            Order savedOrder = orderRepository.save(order);

            for (Cart cart : shopCartItems) {

                Product product = cart.getProduct();

                OrderItem orderItem = new OrderItem();

                orderItem.setOrder(savedOrder);
                orderItem.setProduct(product);
                orderItem.setQuantity(cart.getQuantity());
                orderItem.setPrice(product.getPrice());

                orderItemRepository.save(orderItem);
            }

            // COD stock is deducted immediately.
            // Cashfree stock is deducted only after successful verification.
            if (deductStock) {

                for (Cart cart : shopCartItems) {

                    Product product = productRepository
                            .findByIdForUpdate(
                                    cart.getProduct().getId())
                            .orElseThrow(() ->
                                    new RuntimeException(
                                            "Product not found."));

                    if (!product.isAvailable()
                            || product.getStock() < cart.getQuantity()) {

                        throw new RuntimeException(
                                "Insufficient stock for "
                                        + product.getProductName());
                    }

                    product.setStock(
                            product.getStock() - cart.getQuantity()
                    );

                    if (product.getStock() == 0) {
                        product.setAvailable(false);
                    }

                    productRepository.save(product);
                }
            }

            // Link this shop order to the common payment.
            if (payment != null) {

                PaymentOrder paymentOrder = new PaymentOrder();

                paymentOrder.setPayment(payment);
                paymentOrder.setOrder(savedOrder);

                paymentOrderRepository.save(paymentOrder);
            }

            createdOrders.add(savedOrder);
        }

        return createdOrders;
    }

    // =====================================================
    // REMOVE PURCHASED CART QUANTITIES
    // =====================================================

    private void removePurchasedCartItems(
            User user,
            List<Order> orders) {

        for (Order order : orders) {

            List<OrderItem> orderItems =
                    orderItemRepository.findByOrder(order);

            for (OrderItem orderItem : orderItems) {

                Optional<Cart> cartOptional =
                        cartRepository.findByUserAndProduct(
                                user,
                                orderItem.getProduct());

                if (cartOptional.isEmpty()) {
                    continue;
                }

                Cart cart = cartOptional.get();

                int remaining =
                        cart.getQuantity() - orderItem.getQuantity();

                if (remaining <= 0) {

                    cartRepository.delete(cart);

                } else {

                    cart.setQuantity(remaining);
                    cartRepository.save(cart);
                }
            }
        }
    }

    // =====================================================
    // COD CHECKOUT
    // =====================================================

    @Transactional
    public List<Order> createCodOrders(
            Long userId,
            CheckoutRequest request,
            Payment payment) {

        User user = validateCustomer(userId);

        if (request == null || payment == null) {
            throw new RuntimeException(
                    "Invalid COD checkout request.");
        }

        if (!"COD".equalsIgnoreCase(payment.getPaymentMethod())) {
            throw new RuntimeException("Invalid payment method.");
        }

        List<Cart> cartItems = getValidatedCart(user);

        List<Order> orders = createShopOrders(
                user,
                request,
                cartItems,
                payment,
                true
        );

        // COD orders are placed, but cash has not yet been collected.
        payment.setPaymentStatus("PENDING");

        removePurchasedCartItems(user, orders);

        return orders;
    }

    // =====================================================
    // CASHFREE: CREATE PENDING ORDERS
    // =====================================================

    @Transactional
    public List<Order> createPendingOrders(
            Long userId,
            CheckoutRequest request,
            Payment payment) {

        User user = validateCustomer(userId);

        if (request == null || payment == null) {
            throw new RuntimeException(
                    "Invalid online payment request.");
        }

        if (!"CASHFREE".equalsIgnoreCase(
                payment.getPaymentMethod())) {

            throw new RuntimeException(
                    "Invalid online payment method.");
        }

        if (!"PENDING".equalsIgnoreCase(
                payment.getPaymentStatus())) {

            throw new RuntimeException(
                    "Payment must be pending before checkout.");
        }

        List<Cart> cartItems = getValidatedCart(user);

        return createShopOrders(
                user,
                request,
                cartItems,
                payment,
                false
        );
    }

    // =====================================================
    // CASHFREE: CONFIRM SUCCESSFUL PAYMENT
    // Call only after backend verifies Cashfree payment.
    // =====================================================

   @Transactional
public List<Order> confirmCashfreeOrders(Payment payment) {

    if (payment == null || payment.getId() == null) {
        throw new RuntimeException("Invalid Cashfree payment.");
    }

    payment = paymentRepository.findById(payment.getId())
            .orElseThrow(() ->
                    new RuntimeException("Payment not found."));

    if (!"CASHFREE".equalsIgnoreCase(payment.getPaymentMethod())) {
        throw new RuntimeException("Invalid Cashfree payment.");
    }

        List<PaymentOrder> links =
                paymentOrderRepository.findByPayment(payment);

        if (links.isEmpty()) {
            throw new RuntimeException(
                    "No orders are linked to this payment.");
        }

        // Idempotency: do not deduct stock twice.
        if ("SUCCESS".equalsIgnoreCase(
                payment.getPaymentStatus())) {

            return links.stream()
                    .map(PaymentOrder::getOrder)
                    .toList();
        }

        if (!"PENDING".equalsIgnoreCase(
                payment.getPaymentStatus())) {

            throw new RuntimeException(
                    "This payment cannot be confirmed.");
        }

        List<Order> orders = links.stream()
                .map(PaymentOrder::getOrder)
                .toList();

        // Aggregate quantities by product.
        Map<Long, Integer> requiredStock = new TreeMap<>();
        Map<Long, Product> products = new HashMap<>();

        for (Order order : orders) {

            if (!"PAYMENT_PENDING".equalsIgnoreCase(
                    order.getStatus())) {

                throw new RuntimeException(
                        "An order is not in payment-pending status.");
            }

            if (!"PENDING".equalsIgnoreCase(
                    order.getPaymentStatus())) {

                throw new RuntimeException(
                        "An order has an invalid payment status.");
            }

            for (OrderItem item :
                    orderItemRepository.findByOrder(order)) {

                Long productId = item.getProduct().getId();

                requiredStock.merge(
                        productId,
                        item.getQuantity(),
                        Integer::sum
                );

                products.put(productId, item.getProduct());
            }
        }

        // Lock products in ascending ID order to reduce deadlocks.
        Map<Long, Product> lockedProducts = new LinkedHashMap<>();

        for (Long productId : requiredStock.keySet()) {

            Product product = productRepository
                    .findByIdForUpdate(productId)
                    .orElseThrow(() ->
                            new RuntimeException(
                                    "A purchased product no longer exists."));

            if (!product.isAvailable()
                    || product.getStock()
                    < requiredStock.get(productId)) {

                throw new RuntimeException(
                        "Payment succeeded, but stock is no longer available "
                                + "for product ID " + productId
                                + ". A refund or manual resolution is required.");
            }

            lockedProducts.put(productId, product);
        }

        // Deduct stock exactly once.
        for (Map.Entry<Long, Product> entry :
                lockedProducts.entrySet()) {

            Product product = entry.getValue();

            int quantity = requiredStock.get(entry.getKey());

            product.setStock(product.getStock() - quantity);

            if (product.getStock() == 0) {
                product.setAvailable(false);
            }

            productRepository.save(product);
        }

        // Activate every linked shop order.
        for (Order order : orders) {

            order.setStatus("PLACED");
            order.setPaymentStatus("SUCCESS");

            orderRepository.save(order);
        }

        payment.setPaymentStatus("SUCCESS");
        payment.setPaidAt(LocalDateTime.now());

        User user = payment.getUser();

        // Remove only quantities included in this checkout.
        removePurchasedCartItems(user, orders);

        return orders;
    }

    // =====================================================
    // CASHFREE: HANDLE FAILED PAYMENT
    // =====================================================

   @Transactional
public void failCashfreeOrders(Payment payment) {

    if (payment == null || payment.getId() == null) {
        throw new RuntimeException("Payment not found.");
    }

    payment = paymentRepository.findById(payment.getId())
            .orElseThrow(() ->
                    new RuntimeException("Payment not found."));

        // Never cancel an already successful payment.
        if ("SUCCESS".equalsIgnoreCase(
                payment.getPaymentStatus())) {

            return;
        }

        if (!"CASHFREE".equalsIgnoreCase(
                payment.getPaymentMethod())) {

            throw new RuntimeException(
                    "Only Cashfree payments can use this operation.");
        }

        List<PaymentOrder> links =
                paymentOrderRepository.findByPayment(payment);

        for (PaymentOrder link : links) {

            Order order = link.getOrder();

            if ("PAYMENT_PENDING".equalsIgnoreCase(
                    order.getStatus())) {

                order.setStatus("CANCELLED");
                order.setPaymentStatus("FAILED");

                orderRepository.save(order);
            }
        }

        payment.setPaymentStatus("FAILED");
    }

    // =====================================================
    // LEGACY CHECKOUT PROTECTION
    // Old endpoint must not bypass Cashfree.
    // =====================================================

    @Transactional
    public List<Order> placeOrders(
            Long userId,
            CheckoutRequest request) {

        if (request == null
                || request.getPaymentMethod() == null
                || !"COD".equalsIgnoreCase(
                request.getPaymentMethod())) {

            throw new RuntimeException(
                    "Please use the payment checkout endpoint "
                            + "and select CASHFREE or COD.");
        }

        throw new RuntimeException(
                "COD checkout must use the payment service.");
    }

    // =====================================================
    // GET CUSTOMER ORDERS
    // =====================================================

@Transactional(readOnly = true)
public List<Order> getOrdersByUser(Long userId) {

    Optional<User> userOptional =
            userRepository.findById(userId);

    if (userOptional.isEmpty()) {
        return List.of();
    }

    List<Order> orders =
            orderRepository.findByUser(userOptional.get());

    for (Order order : orders) {

        Optional<PaymentOrder> paymentLink =
                paymentOrderRepository.findByOrder(order);

        if (paymentLink.isPresent()) {

            Payment payment =
                    paymentLink.get().getPayment();

            if (payment != null) {
                order.setPaymentMethod(
                        payment.getPaymentMethod()
                );
            }
        }
    }

    return orders;
}

    // =====================================================
    // GET SELLER ORDERS
    // =====================================================

    public List<SellerOrderResponse> getOrdersBySeller(Long sellerId) {

        Optional<User> sellerOptional =
                userRepository.findById(sellerId);

        if (sellerOptional.isEmpty()) {
            return List.of();
        }

        Optional<Shop> shopOptional =
                shopRepository.findBySeller(sellerOptional.get());

        if (shopOptional.isEmpty()) {
            return List.of();
        }

        List<Order> orders =
                orderRepository.findByShopOrderByIdDesc(
                        shopOptional.get());

        return orders.stream()
                .filter(order ->
                        !"PAYMENT_PENDING".equalsIgnoreCase(
                                order.getStatus()))
                .map(order -> new SellerOrderResponse(
                        order.getId(),
                        order.getTotalAmount(),
                        order.getStatus(),
                        order.getOrderDate(),
                        order.getFulfillmentType(),
                        order.getDeliveryAddress(),
                        order.getPickupTime()
                ))
                .toList();
    }

    // =====================================================
    // UPDATE ORDER STATUS
    // =====================================================

    @Transactional
    public Optional<Order> updateOrderStatus(
            Long orderId,
            String newStatus) {

        Optional<Order> orderOptional =
                orderRepository.findById(orderId);

        if (orderOptional.isEmpty()) {
            return Optional.empty();
        }

        if (newStatus == null || newStatus.isBlank()) {
            throw new RuntimeException("Invalid order status.");
        }

        newStatus = newStatus.trim().toUpperCase();

        Set<String> allowedStatuses = Set.of(
                "PLACED",
                "CONFIRMED",
                "PREPARING",
                "READY_FOR_PICKUP",
                "SHIPPED",
                "CANCELLED",
                "COMPLETED"
        );

        if (!allowedStatuses.contains(newStatus)) {
            throw new RuntimeException("Invalid order status.");
        }

        Order order = orderOptional.get();

        if ("PAYMENT_PENDING".equalsIgnoreCase(
                order.getStatus())) {

            throw new RuntimeException(
                    "This order is waiting for online payment.");
        }

        // Protect online orders from processing before payment.
        Optional<PaymentOrder> paymentLink =
                paymentOrderRepository.findByOrder(order);

        if (paymentLink.isPresent()) {

            Payment linkedPayment =
                    paymentLink.get().getPayment();

            if ("CASHFREE".equalsIgnoreCase(
                    linkedPayment.getPaymentMethod())
                    && !"SUCCESS".equalsIgnoreCase(
                    linkedPayment.getPaymentStatus())) {

                throw new RuntimeException(
                        "Online payment has not been confirmed.");
            }
        }

        if ("DELIVERY".equalsIgnoreCase(
                order.getFulfillmentType())
                && ("OUT_FOR_DELIVERY".equals(newStatus)
                || "DELIVERED".equals(newStatus)
                || "COMPLETED".equals(newStatus))) {

            throw new RuntimeException(
                    "Delivery status must be updated through "
                            + "the delivery partner process.");
        }

        String oldStatus = order.getStatus();

        order.setStatus(newStatus);

        Order savedOrder = orderRepository.save(order);

        if (oldStatus == null
                || !oldStatus.equalsIgnoreCase(newStatus)) {

            String message;

            switch (newStatus) {

                case "CONFIRMED":
                    message = "Your order #" + orderId
                            + " has been confirmed by the seller!";
                    break;

                case "PREPARING":
                    message = "Your order #" + orderId
                            + " is being prepared.";
                    break;

                case "READY_FOR_PICKUP":
                    message = "Your order #" + orderId
                            + " is ready for collection from the shop.";
                    break;

                case "OUT_FOR_DELIVERY":
                    message = "Your order #" + orderId
                            + " is out for delivery.";
                    break;

                case "DELIVERED":
                    message = "Your order #" + orderId
                            + " has been delivered successfully!";
                    break;

                case "COMPLETED":
                    message = "Your order #" + orderId
                            + " has been completed successfully.";
                    break;

                case "CANCELLED":
                    message = "Your order #" + orderId
                            + " has been cancelled.";
                    break;

                default:
                    message = "Your order #" + orderId
                            + " status has been updated to "
                            + newStatus + ".";
            }

            notificationService.createNotification(
                    order.getUser(),
                    message,
                    "ORDER_" + newStatus
            );

            try {

                User customer = order.getUser();

                if (customer.getEmail() != null
                        && !customer.getEmail().isBlank()) {

                    emailService.sendOrderStatusEmail(
                            customer.getEmail(),
                            customer.getName(),
                            orderId,
                            newStatus
                    );
                }

            } catch (Exception e) {

                System.err.println(
                        "Email sending failed: " + e.getMessage());
            }
        }

        return Optional.of(savedOrder);
    }

    // =====================================================
    // VERIFY PICKUP CODE AND COMPLETE ORDER
    // =====================================================


// CONFIRM COD CASH COLLECTION FOR ONE ORDER
private void confirmCodCashCollected(Order order) {

    PaymentOrder paymentLink = paymentOrderRepository
            .findByOrder(order)
            .orElseThrow(() ->
                    new RuntimeException(
                            "Payment record not found for this order."));

    Payment payment = paymentLink.getPayment();

    if (payment == null) {
        throw new RuntimeException("Payment record is missing.");
    }

    String method = payment.getPaymentMethod();

    // Cashfree must already be successfully verified.
    if ("CASHFREE".equalsIgnoreCase(method)) {

        if (!"SUCCESS".equalsIgnoreCase(
                payment.getPaymentStatus())) {
            throw new RuntimeException(
                    "Online payment has not been confirmed.");
        }

        return;
    }

    if (!"COD".equalsIgnoreCase(method)) {
        throw new RuntimeException("Unsupported payment method.");
    }

    // Prevent duplicate cash confirmation.
    if ("SUCCESS".equalsIgnoreCase(order.getPaymentStatus())) {
        return;
    }

    if (!"PENDING".equalsIgnoreCase(order.getPaymentStatus())
            || !"PENDING".equalsIgnoreCase(payment.getPaymentStatus())) {
        throw new RuntimeException(
                "This COD payment cannot be confirmed.");
    }

    // Mark only this shop order as paid.
    order.setPaymentStatus("SUCCESS");
    orderRepository.save(order);

    // Mark the overall payment successful only when
    // every order linked to it has been paid.
    List<PaymentOrder> links =
            paymentOrderRepository.findByPayment(payment);

    boolean allOrdersPaid = !links.isEmpty();

    for (PaymentOrder link : links) {
        Order linkedOrder = link.getOrder();

        if (!"SUCCESS".equalsIgnoreCase(
                linkedOrder.getPaymentStatus())) {
            allOrdersPaid = false;
            break;
        }
    }

    if (allOrdersPaid) {
        payment.setPaymentStatus("SUCCESS");
        payment.setPaidAt(LocalDateTime.now());
    }
}


   
@Transactional
public Optional<Order> verifyPickupCode(
        Long orderId,
        String enteredCode) {

    Order order = orderRepository.findById(orderId)
            .orElse(null);

    if (order == null) {
        return Optional.empty();
    }

    if (!"PICKUP".equalsIgnoreCase(
            order.getFulfillmentType())) {
        throw new RuntimeException(
                "This is not a pickup order.");
    }

    if (!"READY_FOR_PICKUP".equalsIgnoreCase(
            order.getStatus())) {
        throw new RuntimeException(
                "Order must be ready for pickup first.");
    }

    if (enteredCode == null
            || order.getPickupCode() == null
            || !order.getPickupCode().equals(
                    enteredCode.trim())) {
        throw new RuntimeException(
                "Incorrect pickup code.");
    }

    // Confirm COD cash or validate successful Cashfree payment.
    confirmCodCashCollected(order);

    return updateOrderStatus(orderId, "COMPLETED");
}

}
