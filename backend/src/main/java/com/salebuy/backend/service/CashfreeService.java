
package com.salebuy.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class CashfreeService {

    @Value("${cashfree.app-id}")
    private String appId;

    @Value("${cashfree.secret-key}")
    private String secretKey;

    @Value("${cashfree.base-url}")
    private String baseUrl;

    @Value("${cashfree.api-version}")
    private String apiVersion;

    private final RestClient restClient;

    public CashfreeService(RestClient.Builder builder) {
        this.restClient = builder.build();
    }

    // CREATE CASHFREE PAYMENT ORDER
    public Map createCashfreeOrder(
            String orderId,
            double amount,
            String customerId,
            String customerName,
            String customerEmail,
            String customerPhone,
            String returnUrl) {

        Map<String, Object> customerDetails = new HashMap<>();

        customerDetails.put("customer_id", customerId);
        customerDetails.put("customer_name", customerName);
        customerDetails.put("customer_email", customerEmail);
        customerDetails.put("customer_phone", customerPhone);

        Map<String, Object> orderMeta = new HashMap<>();
        orderMeta.put("return_url", returnUrl);

        Map<String, Object> requestBody = new HashMap<>();

        requestBody.put("order_id", orderId);
        requestBody.put("order_amount", amount);
        requestBody.put("order_currency", "INR");
        requestBody.put("customer_details", customerDetails);
        requestBody.put("order_meta", orderMeta);

        return restClient.post()
                .uri(baseUrl + "/orders")
                .contentType(MediaType.APPLICATION_JSON)
                .accept(MediaType.APPLICATION_JSON)
                .header("x-client-id", appId)
                .header("x-client-secret", secretKey)
                .header("x-api-version", apiVersion)
                .body(requestBody)
                .retrieve()
                .body(Map.class);
    }

    // GET ALL PAYMENTS FOR A CASHFREE ORDER
    public List<Map> getPaymentsForOrder(String cashfreeOrderId) {

        List<Map> payments = restClient.get()
                .uri(
                        baseUrl + "/orders/{orderId}/payments",
                        cashfreeOrderId
                )
                .accept(MediaType.APPLICATION_JSON)
                .header("x-client-id", appId)
                .header("x-client-secret", secretKey)
                .header("x-api-version", apiVersion)
                .retrieve()
                .body(List.class);

        return payments == null
                ? Collections.emptyList()
                : payments;
    }
}
