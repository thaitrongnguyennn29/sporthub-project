package com.sporthub.support.repository;

import com.sporthub.support.entity.SupportTicket;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SupportTicketRepository extends JpaRepository<SupportTicket, Long> {

    // Lấy toàn bộ yêu cầu hỗ trợ mới nhất lên đầu để Admin lọc và đối soát
    List<SupportTicket> findAllByOrderByCreatedAtDesc();
}