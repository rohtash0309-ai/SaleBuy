
package com.salebuy.backend.repository;

import com.salebuy.backend.entity.Shop;
import com.salebuy.backend.entity.Order;
import com.salebuy.backend.entity.User;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {

    // Find orders by shop, newest first
    List<Order> findByShopOrderByIdDesc(Shop shop);

    // Find orders by customer
    List<Order> findByUser(User user);

    // Calculate total revenue by order status
    @Query("""
        SELECT COALESCE(SUM(o.totalAmount), 0)
        FROM Order o
        WHERE UPPER(o.status) = UPPER(:status)
    """)
    Double calculateRevenueByStatus(@Param("status") String status);

    // Get all orders for admin with customer information
    @Query("""
        SELECT o FROM Order o
        LEFT JOIN FETCH o.user
        ORDER BY o.id DESC
    """)
    List<Order> findAllOrdersForAdmin();

    // Monthly sales analytics - delivered orders
    @Query(value = """
        SELECT
            MONTH(order_date) AS month,
            COALESCE(SUM(total_amount), 0) AS revenue
        FROM orders
        WHERE YEAR(order_date) = :year
          AND UPPER(status) = 'DELIVERED'
        GROUP BY MONTH(order_date)
        ORDER BY MONTH(order_date)
    """, nativeQuery = true)
    List<Object[]> getMonthlySales(@Param("year") int year);

    // Count delivered orders for a selected year
    @Query(value = """
        SELECT COUNT(*)
        FROM orders
        WHERE YEAR(order_date) = :year
          AND UPPER(status) = 'DELIVERED'
    """, nativeQuery = true)
    long countDeliveredOrdersByYear(@Param("year") int year);

    // Order status analytics
    @Query("""
        SELECT UPPER(o.status), COUNT(o)
        FROM Order o
        GROUP BY UPPER(o.status)
    """)
    List<Object[]> getOrderStatusCounts();

    // Year-wise order status counts
    @Query(value = """
        SELECT UPPER(status), COUNT(*)
        FROM orders
        WHERE YEAR(order_date) = :year
        GROUP BY UPPER(status)
    """, nativeQuery = true)
    List<Object[]> getOrderStatusCountsByYear(@Param("year") int year);

    // Find orders ready for delivery
    List<Order> findByStatusIgnoreCaseAndFulfillmentTypeIgnoreCase(
            String status,
            String fulfillmentType
    );

    // Lock an order while a delivery partner accepts it
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM Order o WHERE o.id = :orderId")
    Optional<Order> findByIdForUpdate(@Param("orderId") Long orderId);

}
