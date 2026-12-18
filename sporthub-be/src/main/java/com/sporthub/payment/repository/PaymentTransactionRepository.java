package com.sporthub.payment.repository;

import com.sporthub.payment.entity.PaymentTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentTransactionRepository extends JpaRepository<PaymentTransaction, Long> {

    // Kiểm tra mã giao dịch ngân hàng đã từng xử lý chưa (chống trùng khi webhook bắn lặp)
    boolean existsByTransactionRef(String transactionRef);
}