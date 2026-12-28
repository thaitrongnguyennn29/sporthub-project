# ===== GIAI ĐOẠN 1: BIÊN DỊCH MÃ NGUỒN SPRING BOOT BẰNG MAVEN + JDK 25 =====
FROM maven:3-eclipse-temurin-25 AS build
WORKDIR /workspace

# Tận dụng cache layer Docker cho thư viện Maven (dùng sẵn mvn trong image, tránh lỗi 429 khi tải mvnw)
COPY pom.xml ./
RUN mvn -B dependency:go-offline

# Biên dịch mã nguồn thành file JAR thực thi
COPY src src
RUN mvn -B clean package -DskipTests

# ===== GIAI ĐOẠN 2: CHẠY ỨNG DỤNG NHẸ & AN TOÀN BẰNG JRE 25 =====
FROM eclipse-temurin:25-jre
WORKDIR /app

# Tạo tài khoản không có quyền root để tăng an toàn container
RUN groupadd --system sporthub && useradd --system --gid sporthub sporthub

COPY --from=build /workspace/target/sporthub-backend-*.jar app.jar
RUN chown sporthub:sporthub app.jar
USER sporthub

# Kích hoạt cấu hình Production và giới hạn RAM vừa với gói Render Starter (512MB)
ENV SPRING_PROFILES_ACTIVE=prod
ENV JAVA_TOOL_OPTIONS="-Xms128m -Xmx256m -XX:MaxMetaspaceSize=128m"

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]