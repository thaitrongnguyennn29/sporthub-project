import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AlertCircle, Clock, Loader2, RotateCcw } from "lucide-react";
import { buildFieldPath } from "../../utils/text-utils";
import { TODAY_DATE } from "../../utils/datetime-utils";
import Button from "../../components/ui/button";
import BookingStepper from "./components/booking-stepper";
import StepPaymentCheckout from "./components/order/step-payment-checkout";
import StepBookingSuccess from "./components/order/step-booking-success";
import { cancelBooking, getBookingDetail } from "../../services/booking-api";

const BOOKING_DRAFT_KEY = "sporthub_booking_draft";

// ===== 1. CHUYỂN JSON PHẲNG TỪ BE SANG DẠNG PROPS MÀ BƯỚC 4 & BƯỚC 5 ĐANG DÙNG =====
function mapDetailToViewData(detail) {
  const field = {
    id: detail.fieldId,
    name: detail.fieldName,
    address: detail.fieldAddress,
    phone: detail.fieldPhone,
    coverImage: detail.fieldCoverImage,
    googleMapsUrl: detail.fieldGoogleMapsUrl,
  };

  const selectedBooking = {
    subField: {
      id: detail.subFieldId,
      name: detail.subFieldName,
      type: detail.subFieldType,
    },
    slot: {
      startTime: detail.startTime,
      endTime: detail.endTime,
      price: detail.totalAmount,
      isPeakHour: detail.isPeakHour,
      allowPayLater: detail.allowPayLater,
      depositPercent: detail.depositPercent,
    },
    price: detail.totalAmount,
  };

  const contactInfo = {
    fullName: detail.customerName,
    phone: detail.customerPhone,
    email: detail.customerEmail || "",
    note: detail.note || "",
  };

  const bookingOrder = {
    bookingCode: detail.bookingCode,
    status: detail.status,
    paymentMethod: detail.paymentMethod,
    paymentStatus: detail.paymentStatus,
    totalAmount: detail.totalAmount,
    depositAmount: detail.depositAmount,
    paidAmount: detail.paidAmount,
    expiresAt: detail.expiresAt,
    confirmedAt: detail.confirmedAt,
    allowPayLater: detail.allowPayLater,
    depositPercent: detail.depositPercent,
  };

  return {
    field,
    selectedDate: detail.bookingDate,
    selectedBooking,
    contactInfo,
    bookingOrder,
  };
}

// ===== 2. TRANG CHI TIẾT & THANH TOÁN ĐƠN THẬT (/booking/:bookingCode) =====
export default function BookingOrderPage() {
  const { bookingCode } = useParams();
  // Đổi mã đơn trên URL -> đổi key -> React tự làm sạch state cũ
  return <BookingOrderContent key={bookingCode} bookingCode={bookingCode} />;
}

function BookingOrderContent({ bookingCode }) {
  const navigate = useNavigate();
  const [detail, setDetail] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isCancelled = false;

    async function fetchOrder() {
      try {
        const data = await getBookingDetail(bookingCode);
        if (!isCancelled) {
          setDetail(data);
        }
      } catch (err) {
        if (!isCancelled) {
          setErrorMessage(err.message || "Không tìm thấy thông tin đơn đặt sân.");
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    void fetchOrder();
    return () => {
      isCancelled = true;
    };
  }, [bookingCode]);

  // Trạng thái 1: Đang tải dữ liệu đơn từ DB
  if (isLoading) {
    return (
      <div className="min-h-[70vh] bg-pale-green pt-32 pb-16 px-4">
        <div className="mx-auto flex max-w-md flex-col items-center rounded-2xl border border-light-green bg-white p-8 text-center">
          <Loader2 size={28} className="animate-spin text-emerald" />
          <p className="mt-3 font-body text-sm font-medium text-ink-muted">
            Đang tải thông tin đơn đặt sân...
          </p>
        </div>
      </div>
    );
  }

  // Trạng thái 2: Không tìm thấy mã đơn hoặc không có quyền xem
  if (errorMessage || !detail) {
    return (
      <div className="min-h-[70vh] bg-pale-green pt-28 pb-16 px-4">
        <div className="mx-auto max-w-lg rounded-2xl border border-light-green bg-white p-8 text-center shadow-[0_2px_8px_rgba(24,56,45,0.04)]">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 text-rose-600">
            <AlertCircle size={26} />
          </span>
          <h1 className="mt-4 font-heading text-2xl font-bold uppercase text-forest">
            Không tìm thấy đơn đặt sân
          </h1>
          <p className="mt-2 font-body text-sm text-ink-muted">{errorMessage}</p>
          <Button to="/fields" className="mt-6">
            Tìm sân bóng ngay
          </Button>
        </div>
      </div>
    );
  }

  const { field, selectedDate, selectedBooking, contactInfo, bookingOrder } =
    mapDetailToViewData(detail);

  const currentStep = detail.status === "CONFIRMED" ? 5 : 4;

  const handleBackToField = () => {
    const query = selectedDate && selectedDate !== TODAY_DATE ? `?date=${selectedDate}` : "";
    navigate(`${buildFieldPath(field)}${query}`);
  };

  // Bước 4 bấm hủy -> gọi POST /cancel nhả ô trống rồi quay về trang chọn giờ của sân
  const handleCancelHold = async () => {
    try {
      await cancelBooking(detail.bookingCode);
    } catch {
      // Nếu đơn đã quá hạn trước đó vẫn cho quay về chọn lại sân
    }
    handleBackToField();
  };

  // Bước 5 hủy đơn trả sau (>= 3 giờ) -> cập nhật trạng thái ngay sang CANCELLED
  const handleCancelConfirmed = async () => {
    const updated = await cancelBooking(detail.bookingCode);
    setDetail((prev) => ({
      ...prev,
      status: updated.status || "CANCELLED",
      expiresAt: null,
    }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Bước 4 chốt đơn thành công -> cập nhật state sang CONFIRMED & dọn bản nháp cũ
  const handleCompletePayment = (confirmedOrder) => {
    setDetail((prev) => ({ ...prev, ...confirmedOrder }));
    try {
      sessionStorage.removeItem(BOOKING_DRAFT_KEY);
    } catch {
      // Bỏ qua nếu trình duyệt chặn sessionStorage
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Quyết định giao diện thân trang theo trạng thái thật từ DB
  const renderOrderContent = () => {
    if (detail.status === "PENDING") {
      return (
        <div className="mx-auto max-w-2xl">
          <StepPaymentCheckout
            field={field}
            selectedDate={selectedDate}
            selectedBooking={selectedBooking}
            contactInfo={contactInfo}
            bookingOrder={bookingOrder}
            onCancelHold={handleCancelHold}
            onCompletePayment={handleCompletePayment}
          />
        </div>
      );
    }

    if (detail.status === "CONFIRMED") {
      return (
        <StepBookingSuccess
          field={field}
          selectedDate={selectedDate}
          selectedBooking={selectedBooking}
          contactInfo={contactInfo}
          bookingOrder={bookingOrder}
          onCancelConfirmed={handleCancelConfirmed}
        />
      );
    }

    // Trường hợp EXPIRED hoặc CANCELLED (khách mở lại link cũ hoặc F5 sau khi hết 3 phút)
    const isExpired = detail.status === "EXPIRED";
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-light-green bg-white p-8 text-center shadow-[0_2px_8px_rgba(24,56,45,0.04)]">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 text-amber-600">
          <Clock size={26} />
        </span>
        <h1 className="mt-4 font-heading text-2xl font-bold uppercase text-forest">
          {isExpired ? "Đơn đặt sân đã hết hạn giữ chỗ" : "Đơn đặt sân đã được hủy"}
        </h1>
        <p className="mt-2 font-body text-sm text-ink-muted">
          Mã đơn <strong className="text-forest">{detail.bookingCode}</strong> không còn hiệu lực.
          Khung giờ này đã được mở lại trên lịch sân.
        </p>
        <Button onClick={handleBackToField} className="mt-6">
          <RotateCcw size={15} />
          <span>Chọn lại khung giờ</span>
        </Button>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-pale-green text-ink">
      {/* Header gọn + Thanh tiến trình 5 bước */}
      <section
        aria-label="Tiến trình đặt sân"
        className="relative z-20 pt-24 pb-7 sm:pb-8 bg-linear-to-br from-forest to-emerald shadow-[0_8px_24px_rgba(14,36,31,0.14)]"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <BookingStepper currentStep={currentStep} />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8">
        {renderOrderContent()}
      </section>
    </div>
  );
}