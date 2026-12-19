package com.sporthub.payment.repository;

import com.sporthub.payment.entity.PaymentTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface PaymentTransactionRepository extends JpaRepository<PaymentTransaction, Long> {

    // Kiểm tra mã giao dịch ngân hàng đã từng xử lý chưa (chống trùng khi webhook bắn lặp)
    boolean existsByTransactionRef(String transactionRef);

    long countByStatusNot(String status);

    @Query("SELECT COALESCE(SUM(pt.amount), 0) FROM PaymentTransaction pt WHERE pt.status = 'CONFIRMED'")
    long sumConfirmedAmount();

    List<PaymentTransaction> findAllByOrderByReceivedAtDesc();
}