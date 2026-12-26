package com.sporthub.support.entity;

import com.sporthub.support.dto.NewFieldInfo;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.OffsetDateTime;

@Entity
@Table(name = "support_tickets")
public class SupportTicket {

    // ===== 1. ĐỊNH DANH & NGƯỜI GỬI YÊU CẦU =====
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // NULL nếu khách vãng lai gửi từ biểu mẫu trang chủ #lien-he
    @Column(name = "user_id")
    private Long userId;

    // Phân loại: GENERAL | OWNER_PARTNER | ADD_FIELD
    @Column(name = "category", nullable = false, length = 30)
    private String category;

    @Column(name = "sender_name", nullable = false, length = 150)
    private String senderName;

    @Column(name = "sender_phone", nullable = false, length = 20)
    private String senderPhone;

    @Column(name = "sender_email", length = 254)
    private String senderEmail;

    // ===== 2. NỘI DUNG TRAO ĐỔI & PHẢN HỒI QUẢN TRỊ =====
    @Column(name = "subject", nullable = false, length = 160)
    private String subject;

    @Column(name = "content", nullable = false, columnDefinition = "TEXT")
    private String content;

    // Trạng thái: OPEN (chờ xử lý) | RESOLVED (đã xử lý)
    @Column(name = "status", nullable = false, length = 20)
    private String status = "OPEN";

    @Column(name = "admin_reply", columnDefinition = "TEXT")
    private String adminReply;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Column(name = "resolved_at")
    private OffsetDateTime resolvedAt;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "new_field", columnDefinition = "jsonb")
    private NewFieldInfo newField;

    // ===== 3. GETTER & SETTER =====

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }

    public Long getId() {
        return id;
    }
    public void setId(Long id) {
        this.id = id;
    }

    public Long getUserId() {
        return userId;
    }
    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getCategory() {
        return category;
    }
    public void setCategory(String category) {
        this.category = category;
    }

    public String getSenderName() {
        return senderName;
    }
    public void setSenderName(String senderName) {
        this.senderName = senderName;
    }

    public String getSenderPhone() {
        return senderPhone;
    }
    public void setSenderPhone(String senderPhone) {
        this.senderPhone = senderPhone;
    }

    public String getSenderEmail() {
        return senderEmail;
    }
    public void setSenderEmail(String senderEmail) {
        this.senderEmail = senderEmail;
    }

    public String getSubject() {
        return subject;
    }
    public void setSubject(String subject) {
        this.subject = subject;
    }

    public String getStatus() {
        return status;
    }
    public void setStatus(String status) {
        this.status = status;
    }

    public String getAdminReply() {
        return adminReply;
    }
    public void setAdminReply(String adminReply) {
        this.adminReply = adminReply;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }
    public void setCreatedAt(OffsetDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public OffsetDateTime getResolvedAt() {
        return resolvedAt;
    }
    public void setResolvedAt(OffsetDateTime resolvedAt) {
        this.resolvedAt = resolvedAt;
    }

    public NewFieldInfo getNewField() {
        return newField;
    }
    public void setNewField(NewFieldInfo newField) {
        this.newField = newField;
    }
}