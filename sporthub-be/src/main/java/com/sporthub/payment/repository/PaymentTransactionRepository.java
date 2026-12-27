package com.sporthub.payment.repository;

import com.sporthub.payment.entity.PaymentTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface PaymentTransactionRepository extends JpaRepository<PaymentTransaction, Long> {

    // Kiểm tra mã giao dịch ngân hàng đã từng xử lý chưa (chống trùng khi webhook bắn lặp)
    boolean existsByTransactionRef(String transactionRef);

    // Đếm tổng giao dịch cần đối soát (lỗi trạng thái hoặc chuyển dư so với tổng tiền đơn)
    @Query("""
            SELECT COUNT(pt) FROM PaymentTransaction pt
            LEFT JOIN Booking b ON b.id = pt.bookingId
            WHERE pt.status <> 'CONFIRMED'
               OR (b.id IS NOT NULL AND pt.amount > b.totalAmount)
            """)
    long countAbnormalTransactions();

    @Query("SELECT COALESCE(SUM(pt.amount), 0) FROM PaymentTransaction pt WHERE pt.status = 'CONFIRMED'")
    long sumConfirmedAmount();

    List<PaymentTransaction> findAllByOrderByReceivedAtDesc();
}