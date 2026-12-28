package com.sporthub.field.repository;

import com.sporthub.booking.entity.Booking;
import com.sporthub.common.util.TextNormalizer;
import com.sporthub.field.entity.Field;
import com.sporthub.field.entity.PricingRule;
import com.sporthub.field.entity.SubField;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

public final class FieldSpecification {

    private static final double FUZZY_FALLBACK_THRESHOLD = 0.60;
    private static final List<String> DIGIT_BOUNDARIES = List.of(" ", ",", ".", "-", ")", "/");
    private static final Map<String, String> CANONICAL_FIELD_TYPES = Map.of(
            "san 5", "Sân 5",
            "san 7", "Sân 7",
            "san 11", "Sân 11"
    );

    private FieldSpecification() {}

    // ===== 1. ĐIỂM VÀO CÔNG KHAI: TẦNG 1 (KHỚP CHẶT) & TẦNG 2 (TÌM MỜ DỰ PHÒNG) =====
    public static Specification<Field> buildStrictFilter(
            String q,
            List<String> wards,
            List<String> types,
            LocalDate targetDate,
            LocalTime startTime,
            ZonedDateTime nowVn
    ) {
        return buildFilter(q, wards, types, targetDate, startTime, nowVn, false);
    }

    public static Specification<Field> buildFuzzyFilter(
            String q,
            List<String> wards,
            List<String> types,
            LocalDate targetDate,
            LocalTime startTime,
            ZonedDateTime nowVn
    ) {
        return buildFilter(q, wards, types, targetDate, startTime, nowVn, true);
    }

    public static boolean canUseFuzzyFallback(String q) {
        String normalizedKeyword = TextNormalizer.normalize(q);
        // Cần >= 4 ký tự và có ít nhất 1 chữ cái (tránh chạy tìm mờ cho chuỗi toàn số như "1234")
        return normalizedKeyword.length() >= 4
                && normalizedKeyword.chars().anyMatch(Character::isLetter);
    }

    // ===== 2. GHÉP BỘ LỌC CHUNG: (TỪ KHÓA q OR PHƯỜNG) AND (LOẠI SÂN / LỊCH TRỐNG) =====
    private static Specification<Field> buildFilter(
            String q,
            List<String> wards,
            List<String> types,
            LocalDate targetDate,
            LocalTime startTime,
            ZonedDateTime nowVn,
            boolean isFuzzy
    ) {
        List<Specification<Field>> specs = new ArrayList<>();
        specs.add((root, query, cb) -> cb.equal(root.get("status"), "ACTIVE"));

        String normalizedKeyword = TextNormalizer.normalize(q);
        List<String> normalizedWards = normalizeList(wards);

        if (!normalizedKeyword.isEmpty() || !normalizedWards.isEmpty()) {
            String rawLower = q == null ? "" : q.trim().toLowerCase();
            specs.add((root, query, cb) -> {
                List<Predicate> keywordOrWard = new ArrayList<>();

                if (!normalizedKeyword.isEmpty()) {
                    Predicate keywordPredicate = isFuzzy
                            ? buildFuzzyKeywordPredicate(root, query, cb, normalizedKeyword)
                            : buildStrictKeywordPredicate(root, cb, normalizedKeyword, rawLower);
                    keywordOrWard.add(keywordPredicate);
                }

                if (!normalizedWards.isEmpty()) {
                    keywordOrWard.add(unaccentLower(cb, root.get("ward")).in(normalizedWards));
                }

                return cb.or(keywordOrWard.toArray(Predicate[]::new));
            });
        }

        if (targetDate != null) {
            addAvailabilitySpec(specs, types, targetDate, startTime, nowVn);
        } else {
            addTypeSpec(specs, types);
        }

        return Specification.allOf(specs);
    }

    // Lọc cụm sân có ít nhất 1 sân con ACTIVE thuộc loại sân được chọn (khi không lọc ngày/giờ)
    private static void addTypeSpec(List<Specification<Field>> specs, List<String> types) {
        List<String> canonicalTypes = normalizeFieldTypes(types);
        if (canonicalTypes.isEmpty()) {
            return;
        }

        specs.add((root, query, cb) -> {
            Subquery<Long> subQuery = query.subquery(Long.class);
            Root<SubField> subRoot = subQuery.from(SubField.class);
            subQuery.select(subRoot.get("id")).where(
                    cb.equal(subRoot.get("fieldId"), root.get("id")),
                    cb.equal(subRoot.get("status"), "ACTIVE"),
                    subRoot.get("fieldType").in(canonicalTypes)
            );
            return cb.exists(subQuery);
        });
    }

    // Lọc cụm sân có ít nhất 1 ca trống khớp đồng thời (sân con ACTIVE + loại sân nếu có + khung giá ACTIVE + chưa đặt)
    private static void addAvailabilitySpec(
            List<Specification<Field>> specs,
            List<String> types,
            LocalDate targetDate,
            LocalTime startTime,
            ZonedDateTime nowVn
    ) {
        List<String> canonicalTypes = normalizeFieldTypes(types);
        LocalDate today = nowVn.toLocalDate();
        LocalTime currentTime = nowVn.toLocalTime();
        OffsetDateTime nowOffset = nowVn.toOffsetDateTime();

        specs.add((root, query, cb) -> {
            Subquery<Long> slotQuery = query.subquery(Long.class);
            Root<SubField> sf = slotQuery.from(SubField.class);
            Root<PricingRule> pr = slotQuery.from(PricingRule.class);

            List<Predicate> slotPredicates = new ArrayList<>();
            slotPredicates.add(cb.equal(sf.get("fieldId"), root.get("id")));
            slotPredicates.add(cb.equal(sf.get("status"), "ACTIVE"));
            slotPredicates.add(cb.equal(pr.get("fieldId"), root.get("id")));
            slotPredicates.add(cb.equal(pr.get("fieldType"), sf.get("fieldType")));
            slotPredicates.add(cb.isTrue(pr.get("isActive")));

            if (!canonicalTypes.isEmpty()) {
                slotPredicates.add(sf.get("fieldType").in(canonicalTypes));
            }
            if (startTime != null) {
                // Khớp ca trống đang diễn ra tại giờ chơi khách chọn (start_time <= time < end_time)
                slotPredicates.add(cb.lessThanOrEqualTo(pr.get("startTime"), startTime));
                slotPredicates.add(cb.greaterThan(pr.get("endTime"), startTime));
            }
            if (targetDate.equals(today)) {
                slotPredicates.add(cb.greaterThan(pr.get("startTime"), currentTime));
            }

            // Loại bỏ ca đã có đơn CONFIRMED hoặc đơn PENDING còn hạn giữ chỗ 3 phút
            Subquery<Long> bookingQuery = slotQuery.subquery(Long.class);
            Root<Booking> b = bookingQuery.from(Booking.class);

            Predicate occupiedStatus = cb.or(
                    cb.equal(b.get("status"), "CONFIRMED"),
                    cb.and(
                            cb.equal(b.get("status"), "PENDING"),
                            cb.greaterThan(b.get("expiresAt"), nowOffset)
                    )
            );

            bookingQuery.select(b.get("id")).where(
                    cb.equal(b.get("subFieldId"), sf.get("id")),
                    cb.equal(b.get("bookingDate"), targetDate),
                    cb.equal(b.get("startTime"), pr.get("startTime")),
                    occupiedStatus
            );

            slotPredicates.add(cb.not(cb.exists(bookingQuery)));

            slotQuery.select(sf.get("id")).where(slotPredicates.toArray(Predicate[]::new));
            return cb.exists(slotQuery);
        });
    }

    // ===== 3. XỬ LÝ TỪ KHÓA TẦNG 1 (KHỚP CHẶT) & TẦNG 2 (TÌM MỜ PG_TRGM) =====
    private static Predicate buildStrictKeywordPredicate(
            Root<Field> root, CriteriaBuilder cb, String normalizedKeyword, String rawLower
    ) {
        String strictPhrase = normalizeForFuzzy(normalizedKeyword);

        // Bỏ tiền tố "đường " khi tìm địa chỉ, nhưng giữ nguyên nếu gõ tên đường "Dương..."
        if (!rawLower.startsWith("dương ") && strictPhrase.startsWith("duong ") && strictPhrase.length() > 6) {
            strictPhrase = strictPhrase.substring(6).trim();
        }
        // Đồng bộ "sân bóng đá / sân đá bóng / sân bóng / sân banh <tên>" về "sân <tên>"
        strictPhrase = strictPhrase.replaceFirst("^san (bong da|da bong|bong|banh)\\s+", "san ");

        List<Predicate> predicates = new ArrayList<>();
        String afterSan = strictPhrase.startsWith("san ") ? strictPhrase.substring(4).trim() : "";

        // Khi gõ "sân <địa danh có chữ>" (vd: "san quan 8"), chỉ tìm nguyên cụm ở name và phần địa danh ở 3 cột địa chỉ
        if (!afterSan.isEmpty() && afterSan.chars().anyMatch(Character::isLetter)) {
            predicates.add(matchesPhraseInColumn(cb, root.get("name"), strictPhrase));
            for (Expression<String> col : locationColumns(root, cb)) {
                predicates.add(matchesPhraseInColumn(cb, col, afterSan));
            }
        } else {
            for (Expression<String> col : searchableColumns(root, cb)) {
                predicates.add(matchesPhraseInColumn(cb, col, strictPhrase));
            }
        }

        return cb.or(predicates.toArray(Predicate[]::new));
    }

    private static Predicate matchesPhraseInColumn(CriteriaBuilder cb, Expression<String> col, String phrase) {
        Expression<String> targetExpr = searchableExpr(cb, col);
        String[] tokens = phrase.split("\\s+");

        // Gõ dính không dấu cách (vd: "TânBình", "ChảoLửa") -> lược khoảng trắng của cột để khớp ngay Tầng 1
        boolean isGluedKeyword = tokens.length == 1
                && phrase.length() >= 4
                && !Character.isDigit(phrase.charAt(phrase.length() - 1));
        if (isGluedKeyword) {
            Expression<String> compacted = cb.function("replace", String.class, targetExpr, cb.literal(" "), cb.literal(""));
            return cb.like(compacted, "%" + phrase + "%");
        }

        // Token toàn số phải đứng sau khoảng trắng để "8" không dính nhầm "18"
        List<String> patternTokens = new ArrayList<>(tokens.length);
        List<String> numericTokens = new ArrayList<>();
        for (String token : tokens) {
            if (isNumericToken(token)) {
                patternTokens.add(" " + token);
                numericTokens.add(token);
            } else {
                patternTokens.add(token);
            }
        }

        Expression<String> paddedCol = padSpaces(cb, targetExpr);
        String orderedPattern = "%" + String.join("%", patternTokens) + "%";

        List<Predicate> columnPredicates = new ArrayList<>();
        columnPredicates.add(cb.like(paddedCol, orderedPattern));

        // Giữ ranh giới số phía sau cho mọi token số (vd: "quan 1" không dính "quan 10/11/12")
        for (String numToken : numericTokens) {
            columnPredicates.add(matchesDigitToken(cb, paddedCol, numToken));
        }

        return cb.and(columnPredicates.toArray(Predicate[]::new));
    }

    private static Predicate buildFuzzyKeywordPredicate(
            Root<Field> root, CriteriaQuery<?> query, CriteriaBuilder cb, String normalizedKeyword
    ) {
        String fuzzyKeyword = normalizeForFuzzy(normalizedKeyword);
        Expression<String> combinedText = combinedSearchableText(root, cb);
        Expression<Double> scoreExpr = cb.function(
                "word_similarity", Double.class, cb.literal(fuzzyKeyword), combinedText
        );

        // Ưu tiên xếp sân có điểm tương đồng cao nhất lên đầu (bỏ qua khi query COUNT)
        if (query != null && query.getResultType() != Long.class && query.getResultType() != long.class) {
            query.orderBy(
                    cb.desc(scoreExpr),
                    cb.desc(root.get("rating")),
                    cb.desc(root.get("reviewsCount"))
            );
        }

        List<Predicate> predicates = new ArrayList<>();
        predicates.add(cb.greaterThanOrEqualTo(scoreExpr, FUZZY_FALLBACK_THRESHOLD));

        // Nếu từ khóa có số (vd: "san van quan dong 8"), bắt buộc kết quả Tầng 2 vẫn khớp đúng con số đó
        Expression<String> paddedCombined = null;
        for (String token : fuzzyKeyword.split("\\s+")) {
            if (isNumericToken(token)) {
                if (paddedCombined == null) {
                    paddedCombined = padSpaces(cb, combinedText);
                }
                predicates.add(matchesDigitToken(cb, paddedCombined, token));
            }
        }

        return cb.and(predicates.toArray(Predicate[]::new));
    }

    // ===== 4. HÀM HỖ TRỢ DÙNG CHUNG =====
    private static List<String> normalizeList(List<String> values) {
        if (values == null) {
            return List.of();
        }
        return values.stream()
                .map(TextNormalizer::normalize)
                .filter(s -> !s.isEmpty())
                .distinct()
                .toList();
    }

    // Ánh xạ loại sân về giá trị chuẩn trong DB để tận dụng index idx_sub_fields_field_type
    private static List<String> normalizeFieldTypes(List<String> types) {
        if (types == null) {
            return List.of();
        }
        return types.stream()
                .filter(s -> s != null && !s.isBlank())
                .map(s -> CANONICAL_FIELD_TYPES.getOrDefault(TextNormalizer.normalize(s), s.trim()))
                .distinct()
                .toList();
    }

    private static Predicate matchesDigitToken(CriteriaBuilder cb, Expression<String> paddedCol, String digitToken) {
        List<Predicate> boundaryChecks = new ArrayList<>(DIGIT_BOUNDARIES.size());
        for (String sep : DIGIT_BOUNDARIES) {
            boundaryChecks.add(cb.like(paddedCol, "% " + digitToken + sep + "%"));
        }
        return cb.or(boundaryChecks.toArray(Predicate[]::new));
    }

    private static boolean isNumericToken(String token) {
        return !token.isEmpty() && token.chars().allMatch(Character::isDigit);
    }

    private static List<Expression<String>> locationColumns(Root<Field> root, CriteriaBuilder cb) {
        Expression<String> streetAddress = root.get("streetAddress");
        Expression<String> ward = root.get("ward");
        Expression<String> legacyArea = cb.coalesce(root.get("legacyArea"), "");
        return List.of(streetAddress, ward, legacyArea);
    }

    private static List<Expression<String>> searchableColumns(Root<Field> root, CriteriaBuilder cb) {
        List<Expression<String>> columns = new ArrayList<>();
        columns.add(root.get("name"));
        columns.addAll(locationColumns(root, cb));
        return columns;
    }

    private static Expression<String> combinedSearchableText(Root<Field> root, CriteriaBuilder cb) {
        List<Expression<String>> columns = searchableColumns(root, cb);
        Expression<String> fullText = columns.get(0);
        for (int i = 1; i < columns.size(); i++) {
            fullText = cb.concat(cb.concat(fullText, " "), columns.get(i));
        }
        return searchableExpr(cb, fullText);
    }

    private static Expression<String> padSpaces(CriteriaBuilder cb, Expression<String> expr) {
        return cb.concat(" ", cb.concat(expr, " "));
    }

    private static Expression<String> unaccentLower(CriteriaBuilder cb, Expression<String> expr) {
        return cb.lower(cb.function("unaccent", String.class, expr));
    }

    private static Expression<String> searchableExpr(CriteriaBuilder cb, Expression<String> expr) {
        return cb.function("replace", String.class, unaccentLower(cb, expr), cb.literal("y"), cb.literal("i"));
    }

    private static String normalizeForFuzzy(String normalizedKeyword) {
        return normalizedKeyword.replace('y', 'i');
    }
}