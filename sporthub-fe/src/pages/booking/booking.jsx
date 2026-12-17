import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { CalendarX2 } from "lucide-react";
import { buildFieldPath } from "../../utils/text-utils";
import { TODAY_DATE } from "../../utils/date-utils";
import Button from "../../components/ui/button";
import { useAuth } from "../../hooks/use-auth";
import BookingStepper from "./components/booking-stepper";
import BookingSummaryCard from "./components/draft/booking-summary-card";
import StepContactInfo from "./components/draft/step-contact-info";
import StepReviewSummary from "./components/draft/step-review-summary";
import { createBooking } from "../../services/booking-api";

const BOOKING_DRAFT_KEY = "sporthub_booking_draft";

function loadSavedBookingDraft() {
  try {
    const raw = sessionStorage.getItem(BOOKING_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.field && parsed?.selectedDate && parsed?.selectedBooking) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

// ===== TRANG NHẬP THÔNG TIN & XÁC NHẬN ĐẶT SÂN (/booking — BƯỚC 2 & BƯỚC 3) =====
export default function BookingPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  // Lấy dữ liệu ca đã chọn ở Bước 1 (ưu tiên location.state, dự phòng sessionStorage khi F5)
  const [draft] = useState(() => {
    const fromState = location.state;
    if (fromState?.field && fromState?.selectedDate && fromState?.selectedBooking) {
      return fromState;
    }
    return loadSavedBookingDraft();
  });

  const isInfoStep = location.pathname === "/booking/info";
  const isConfirmStep = location.pathname === "/booking/confirm";
  const currentStep = isConfirmStep ? 3 : 2;
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [createError, setCreateError] = useState("");
  const [contactDraft, setContactDraft] = useState({
    fullName: null,
    phone: null,
    email: null,
    note: "",
  });

  // Ưu tiên nội dung người dùng nhập, nếu chưa sửa thì điền sẵn từ tài khoản
  const contactInfo = {
    fullName: contactDraft.fullName ?? user?.fullName ?? "",
    phone: contactDraft.phone ?? user?.phone ?? "",
    email: contactDraft.email ?? user?.email ?? "",
    note: contactDraft.note,
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [currentStep]);

  // Trường hợp vào thẳng /booking khi chưa chọn ca ở Bước 1
  if (!draft) {
    return (
      <div className="min-h-[70vh] bg-pale-green pt-28 pb-16 px-4">
        <div className="mx-auto max-w-lg rounded-2xl border border-light-green bg-white p-8 text-center shadow-[0_2px_8px_rgba(24,56,45,0.04)]">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-light-green bg-pale-green text-emerald">
            <CalendarX2 size={26} />
          </span>
          <h1 className="mt-4 font-heading text-2xl font-bold uppercase text-forest">
            Chưa có khung giờ đặt sân
          </h1>
          <p className="mt-2 font-body text-sm text-ink-muted">
            Vui lòng chọn cụm sân và khung giờ thi đấu trước khi tiến hành nhập thông tin đặt sân.
          </p>
          <Button to="/fields" className="mt-6">
            Tìm sân bóng ngay
          </Button>
        </div>
      </div>
    );
  }

  // Nếu gõ /booking hoặc sai đường dẫn con -> tự chuyển sang /booking/info
  if (!isInfoStep && !isConfirmStep) {
    return <Navigate to="/booking/info" replace state={location.state} />;
  }

  // Nếu F5 hoặc vào thẳng /booking/confirm khi chưa có Họ tên & SĐT -> quay về /booking/info
  const hasValidContact = Boolean(contactInfo.fullName.trim() && contactInfo.phone.trim());
  if (isConfirmStep && !hasValidContact) {
    return <Navigate to="/booking/info" replace />;
  }

  const { field, selectedDate, selectedBooking } = draft;

  const handleBackToField = () => {
    const query = selectedDate && selectedDate !== TODAY_DATE ? `?date=${selectedDate}` : "";
    navigate(`${buildFieldPath(field)}${query}`, { state: { field } });
  };

  const handleContactContinue = (cleanContact) => {
    setContactDraft(cleanContact);
    setCreateError("");
    navigate("/booking/confirm");
  };

  const handleEditContact = () => {
    setCreateError("");
    navigate("/booking/info");
  };

  // Bước 3 bấm "Tiếp tục" -> gọi POST /api/bookings tạo đơn -> chuyển hẳn sang /booking/:bookingCode
  const handleConfirmReview = async () => {
    if (isCreatingOrder) return;
    setIsCreatingOrder(true);
    setCreateError("");
    try {
      const order = await createBooking({
        subFieldId: selectedBooking.subField.id,
        pricingRuleId: selectedBooking.slot.id,
        bookingDate: selectedDate,
        customerName: contactInfo.fullName,
        customerPhone: contactInfo.phone,
        customerEmail: contactInfo.email || null,
        note: contactInfo.note || null,
      });

      try {
        sessionStorage.removeItem(BOOKING_DRAFT_KEY);
      } catch {
        // Bỏ qua nếu trình duyệt chặn sessionStorage
      }
      
      navigate(`/booking/${order.bookingCode}`, { replace: true });
    } catch (err) {
      setCreateError(err.message || "Không thể tạo đơn. Vui lòng thử lại.");
    } finally {
      setIsCreatingOrder(false);
    }
  };

  return (
    <div className="min-h-screen bg-pale-green text-ink">
      {/* ===== 1. HEADER GỌN + THANH TIẾN TRÌNH 5 BƯỚC ===== */}.
      <section
        aria-label="Tiến trình đặt sân"
        className="relative z-20 pt-24 pb-7 sm:pb-8 bg-linear-to-br from-forest to-emerald shadow-[0_8px_24px_rgba(14,36,31,0.14)]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <BookingStepper
            currentStep={currentStep}
            onSelectStep={(step) => {
              if (step === 2) handleEditContact();
            }}
            onBackToField={handleBackToField}
          />
        </div>
      </section>

      {/* ===== 2. NỘI DUNG CHÍNH (2 CỘT Ở BƯỚC 2; 1 CỘT Ở BƯỚC 3) ===== */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8">
        {currentStep === 2 && (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {/* Cột trái: Form nhập thông tin */}
            <div className="lg:col-span-8">
              <StepContactInfo
                contactInfo={contactInfo}
                onChangeContact={setContactDraft}
                onBack={handleBackToField}
                onContinue={handleContactContinue}
              />
            </div>

            {/* Cột phải: Thẻ tóm tắt sân đã chọn */}
            <div className="lg:col-span-4 lg:sticky lg:top-24">
              <BookingSummaryCard
                field={field}
                selectedDate={selectedDate}
                selectedBooking={selectedBooking}
                canChangeSlot
                onBackToField={handleBackToField}
              />
            </div>
          </div>
        )}

        {currentStep === 3 && (
          <StepReviewSummary
            field={field}
            selectedDate={selectedDate}
            selectedBooking={selectedBooking}
            contactInfo={contactInfo}
            isSubmitting={isCreatingOrder}
            errorMessage={createError}
            onEditField={handleBackToField}
            onEditContact={handleEditContact}
            onConfirm={handleConfirmReview}
          />
        )}
      </section>
    </div>
  );
}