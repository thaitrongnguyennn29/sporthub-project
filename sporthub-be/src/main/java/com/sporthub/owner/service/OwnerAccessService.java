package com.sporthub.owner.service;

import com.sporthub.field.entity.Field;
import com.sporthub.field.repository.FieldRepository;
import com.sporthub.user.entity.User;
import com.sporthub.user.repository.UserRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.util.NoSuchElementException;
import java.util.Objects;

@Service
public class OwnerAccessService {

    private final UserRepository userRepository;
    private final FieldRepository fieldRepository;

    public OwnerAccessService(UserRepository userRepository, FieldRepository fieldRepository) {
        this.userRepository = userRepository;
        this.fieldRepository = fieldRepository;
    }

    // ===== 1. XÁC THỰC TÀI KHOẢN CHỦ SÂN ĐANG HOẠT ĐỘNG (BỊ KHÓA -> 401 ĐĂNG XUẤT) =====
    public User verifyActiveOwner(Long ownerId) {
        User user = userRepository.findById(ownerId)
                .orElseThrow(() -> new SecurityException("Tài khoản không còn tồn tại."));

        if (!"FIELD_OWNER".equals(user.getRole()) || !"ACTIVE".equals(user.getStatus())) {
            throw new SecurityException("Tài khoản Chủ sân không hợp lệ hoặc đã bị khóa.");
        }
        return user;
    }

    // ===== 2. XÁC THỰC QUYỀN SỞ HỮU SÂN (SAI CHỦ -> 403 CHỐNG IDOR) =====
    public Field getOwnedFieldOrThrow(Long ownerId, Long fieldId) {
        Field field = fieldRepository.findById(fieldId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy cơ sở sân bóng."));

        if (!Objects.equals(field.getOwnerId(), ownerId)) {
            throw new AccessDeniedException("Bạn không có quyền truy cập cơ sở sân bóng này.");
        }
        return field;
    }
}