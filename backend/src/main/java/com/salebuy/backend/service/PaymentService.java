
package com.salebuy.backend.service;

import com.salebuy.backend.dto.CheckoutRequest;
import com.salebuy.backend.entity.Payment;
import com.salebuy.backend.entity.User;
import com.salebuy.backend.entity.Order;
import com.salebuy.backend.repository.PaymentRepository;
import com.salebuy.backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;
    private final OrderService orderService;
    private final CashfreeService cashfreeService;

    public PaymentService(
            PaymentRepository paymentRepository,
            UserRepository userRepository,
            OrderService orderService,
            CashfreeService cashfreeService) {

        this.paymentRepository = paymentRepository;
        this.userRepository = userRepository;
        this.orderService = orderService;
        this.cashfreeService = cashfreeService;
    }

    @Transactional
    public Map<String, Object> createCashfreePayment(
            Long userId,
            CheckoutRequest request) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new RuntimeException("Customer not found."));

        if (!user.isActive()) {
            throw new RuntimeException("Customer account is inactive.");
        }

        Payment payment = new Payment();

        payment.setUser(user);
        payment.setPaymentMethod("CASHFREE");
        payment.setPaymentStatus("PENDING");
        payment.setCreatedAt(LocalDateTime.now());

        // Save payment first to generate its database ID.
        paymentRepository.save(payment);

        // Create pending shop-wise orders.
        List<Order> orders = orderService.createPendingOrders(
                userId, request, payment);

        double totalAmount = orders.stream()
                .mapToDouble(Order::getTotalAmount)
                .sum();

        if (totalAmount <= 0) {
            throw new RuntimeException("Invalid payment amount.");
        }

        payment.setAmount(totalAmount);

        String cashfreeOrderId =
                "SB_" + userId + "_" + UUID.randomUUID()
                        .toString().replace("-", "");

        Map<String, Object> response =
                cashfreeService.createCashfreeOrder(
                        cashfreeOrderId,
                        totalAmount,
                        String.valueOf(userId),
                        user.getName(),
                        user.getEmail(),
                        user.getPhone(),
                        "http://localhost:3000/?page=payment-result"
                );

        payment.setCashfreeOrderId(cashfreeOrderId);

        Object sessionId = response.get("payment_session_id");

        if (sessionId == null) {
            throw new RuntimeException(
                    "Cashfree did not return a payment session.");
        }

        payment.setPaymentSessionId(sessionId.toString());

        paymentRepository.save(payment);

        Map<String, Object> result = new HashMap<>();

        result.put("paymentId", payment.getId());
        result.put("cashfreeOrderId", cashfreeOrderId);
        result.put("paymentSessionId", payment.getPaymentSessionId());
        result.put("amount", totalAmount);
        result.put("orders", orders);

        return result;
    }


@Transactional
public Map<String, Object> verifyCashfreePayment(
        Long paymentId,
        Long userId) {

    User user = userRepository.findById(userId)
            .orElseThrow(() ->
                    new RuntimeException("Customer not found."));

    Payment payment = paymentRepository
            .findByIdAndUser(paymentId, user)
            .orElseThrow(() ->
                    new RuntimeException("Payment not found."));

    if (!"CASHFREE".equalsIgnoreCase(payment.getPaymentMethod())) {
        throw new RuntimeException("Invalid payment method.");
    }

    if ("SUCCESS".equalsIgnoreCase(payment.getPaymentStatus())) {
        Map<String, Object> result = new HashMap<>();
        result.put("status", "SUCCESS");
        result.put("message", "Payment already verified.");
        return result;
    }

    if (!"PENDING".equalsIgnoreCase(payment.getPaymentStatus())) {
        throw new RuntimeException("Payment cannot be verified.");
    }

    List<Map> cashfreePayments =
            cashfreeService.getPaymentsForOrder(
                    payment.getCashfreeOrderId());

    for (Map cashfreePayment : cashfreePayments) {

        String status = String.valueOf(
                cashfreePayment.get("payment_status"));

        if ("SUCCESS".equalsIgnoreCase(status)) {

            Object amountObject =
                    cashfreePayment.get("payment_amount");

            Object currencyObject =
                    cashfreePayment.get("payment_currency");

            if (!(amountObject instanceof Number)) {
                throw new RuntimeException("Invalid Cashfree payment amount.");
            }

            double paidAmount =
                    ((Number) amountObject).doubleValue();

            if (Math.abs(paidAmount - payment.getAmount()) > 0.001
                    || !"INR".equalsIgnoreCase(
                    String.valueOf(currencyObject))) {

                throw new RuntimeException(
                        "Payment amount or currency does not match.");
            }

            Object cfPaymentId =
                    cashfreePayment.get("cf_payment_id");

            payment.setCashfreePaymentId(
                    String.valueOf(cfPaymentId));

            List<Order> orders =
                    orderService.confirmCashfreeOrders(payment);

            Map<String, Object> result = new HashMap<>();
            result.put("status", "SUCCESS");
            result.put("message", "Payment verified successfully.");
            result.put("orders", orders);

            return result;
        }
    }

    Map<String, Object> result = new HashMap<>();
    result.put("status", "PENDING");
    result.put("message", "Payment is not successful yet. Please check again.");

    return result;
}


@Transactional
public Map<String, Object> createCodPayment(
        Long userId,
        CheckoutRequest request) {

    if (request == null
            || !"COD".equalsIgnoreCase(request.getPaymentMethod())) {
        throw new RuntimeException("Invalid COD checkout request.");
    }

    User user = userRepository.findById(userId)
            .orElseThrow(() ->
                    new RuntimeException("Customer not found."));

    if (!user.isActive()) {
        throw new RuntimeException("Customer account is inactive.");
    }

    Payment payment = new Payment();

    payment.setUser(user);
    payment.setPaymentMethod("COD");
    payment.setPaymentStatus("PENDING");
    payment.setCreatedAt(LocalDateTime.now());

    // Save payment before creating linked orders.
    paymentRepository.save(payment);

    // Create shop-wise COD orders and deduct stock.
    List<Order> orders = orderService.createCodOrders(
            userId, request, payment);

    double totalAmount = orders.stream()
            .mapToDouble(Order::getTotalAmount)
            .sum();

    if (totalAmount <= 0) {
        throw new RuntimeException("Invalid order amount.");
    }

    payment.setAmount(totalAmount);
    paymentRepository.save(payment);

    Map<String, Object> result = new HashMap<>();

    result.put("paymentId", payment.getId());
    result.put("paymentMethod", "COD");
    result.put("paymentStatus", "PENDING");
    result.put("amount", totalAmount);
    result.put("orders", orders);
    result.put("message", "COD orders placed successfully.");

    return result;
}


}
