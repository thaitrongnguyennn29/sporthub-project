package com.sporthub.security;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// Bộ unit test cho JwtService (tạo JWT token đăng nhập)
@ExtendWith(MockitoExtension.class)
class JwtServiceTest {

    @Mock
    private JwtEncoder jwtEncoder;

    // Tạo JWT token: ký đúng thuật toán HS256, gắn đủ userId (sub), vai trò (role) và thời hạn sống đúng 60 phút
    @Test
    void generateToken_encodesHs256ClaimsWithUserIdRoleAnd60MinuteTtl() {
        JwtService jwtService = new JwtService(jwtEncoder);
        Jwt mockJwt = new Jwt(
                "signed.jwt.token",
                Instant.now(),
                Instant.now().plusSeconds(3600),
                Map.of("alg", "HS256"),
                Map.of("sub", "7", "role", "FIELD_OWNER")
        );
        when(jwtEncoder.encode(any(JwtEncoderParameters.class))).thenReturn(mockJwt);

        String token = jwtService.generateToken(7L, "FIELD_OWNER");

        assertEquals("signed.jwt.token", token);
        ArgumentCaptor<JwtEncoderParameters> captor = ArgumentCaptor.forClass(JwtEncoderParameters.class);
        verify(jwtEncoder).encode(captor.capture());

        JwtEncoderParameters params = captor.getValue();
        assertEquals(MacAlgorithm.HS256, params.getJwsHeader().getAlgorithm());
        assertEquals("7", params.getClaims().getSubject());
        assertEquals("FIELD_OWNER", params.getClaims().getClaim("role"));
        assertEquals(
                Duration.ofMinutes(60),
                Duration.between(params.getClaims().getIssuedAt(), params.getClaims().getExpiresAt())
        );
    }
}