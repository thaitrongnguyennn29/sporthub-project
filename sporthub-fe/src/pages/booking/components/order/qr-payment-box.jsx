import { useState } from "react";
import { Check, Copy, QrCode } from "lucide-react";
import { formatCurrencyVnd } from "../../../../utils/format-utils";

// ===== 1. THÔNG TIN TÀI KHOẢN NHẬN CHUYỂN KHOẢN TẬP TRUNG CỦA SPORTHUB =====
const BANK_INFO = {
  bankId: import.meta.env.VITE_VIETQR_BANK_ID || "MB",
  bankName: import.meta.env.VITE_VIETQR_BANK_NAME || "MB Bank (Ngân hàng Quân Đội)",
  accountNumber: import.meta.env.VITE_VIETQR_ACCOUNT_NO || "0833644666",
  accountHolder: import.meta.env.VITE_VIETQR_ACCOUNT_NAME || "SPORTHUB",
};

// Tạo đường dẫn ảnh VietQR chuẩn Napas (quét app ngân hàng tự điền sẵn số tiền & nội dung)
function buildVietQrUrl(bookingCode, amount) {
  const params = new URLSearchParams({
    amount: String(amount),
    addInfo: bookingCode,
    accountName: BANK_INFO.accountHolder,
  });
  return `https://img.vietqr.io/image/${BANK_INFO.bankId}-${BANK_INFO.accountNumber}-compact.png?${params.toString()}`;
}

// ===== 2. DÒNG THÔNG TIN CHUYỂN KHOẢN CÓ NÚT SAO CHÉP =====
function TransferRow({ label, value, copyValue, copiedKey, onCopy }) {
  const isCopied = copiedKey === label;

 return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <p className="font-body text-xs font-medium text-ink-muted">{label}</p>
        <p className="mt-0.5 truncate font-body text-sm font-bold text-forest">
          {value}
        </p>
      </div>

      {copyValue && (
        <button
          type="button"
          onClick={() => onCopy(label, copyValue)}
          className="inline-flex h-9 sm:h-auto shrink-0 items-center gap-1 rounded-lg border border-light-green bg-white px-3 sm:px-2.5 sm:py-1 font-body text-xs font-semibold text-ink-muted transition-colors hover:border-emerald hover:text-forest cursor-pointer"
        >
          {isCopied ? (
            <>
              <Check size={12} className="text-emerald" />
              <span className="text-emerald">Đã chép</span>
            </>
          ) : (
            <>
              <Copy size={12} />
              <span>Chép</span>
            </>
          )}
        </button>
      )}
    </div>
  );
}

// ===== 3. KHUNG MÃ VIETQR & THÔNG TIN CHUYỂN KHOẢN (BƯỚC 4) =====
export default function QrPaymentBox({ bookingCode, amount }) {
  const [copiedKey, setCopiedKey] = useState("");
  const [failedQrUrl, setFailedQrUrl] = useState(null);

  const qrUrl = buildVietQrUrl(bookingCode, amount);
  const isQrBroken = failedQrUrl === qrUrl;

  const handleCopy = async (key, text) => {
    try {
      await navigator.clipboard.writeText(String(text));
    } catch {
      // Bỏ qua nếu trình duyệt chặn quyền clipboard
    }
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey((current) => (current === key ? "" : current));
    }, 1500);
  };

  return (
    <div className="rounded-xl border border-light-green bg-page/70 p-4 sm:p-5">
      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
        {/* Cột trái: Ảnh mã VietQR chuẩn ngân hàng */}
        <div className="flex shrink-0 flex-col items-center sm:pt-2">
          <div className="flex size-44 sm:size-48 items-center justify-center overflow-hidden rounded-2xl border border-light-green bg-white p-2 shadow-xs">
            {isQrBroken ? (
              <div className="flex flex-col items-center gap-1.5 text-center text-ink-muted">
                <QrCode size={32} className="text-emerald/60" />
                <span className="font-body text-xs">Không tải được ảnh QR</span>
              </div>
            ) : (
              <img
                src={qrUrl}
                alt={`Mã VietQR thanh toán đơn ${bookingCode}`}
                onError={() => setFailedQrUrl(qrUrl)}
                className="h-full w-full object-contain"
              />
            )}
          </div>
          <span className="mt-2 inline-flex items-center gap-1 font-body text-xs font-semibold text-ink-muted">
            <QrCode size={12} className="text-emerald" />
            Quét bằng app Ngân hàng / MoMo
          </span>
        </div>

        {/* Cột phải: Thông tin chuyển khoản thủ công & nút sao chép */}
        <div className="w-full min-w-0 flex-1 divide-y divide-light-green/70">
          <TransferRow label="Ngân hàng" value={BANK_INFO.bankName} />
          <TransferRow
            label="Số tài khoản"
            value={BANK_INFO.accountNumber}
            copyValue={BANK_INFO.accountNumber}
            copiedKey={copiedKey}
            onCopy={handleCopy}
          />
          <TransferRow label="Chủ tài khoản" value={BANK_INFO.accountHolder} />
          <TransferRow
            label="Số tiền cần chuyển"
            value={formatCurrencyVnd(amount)}
            copyValue={amount}
            copiedKey={copiedKey}
            onCopy={handleCopy}
          />
          <TransferRow
            label="Nội dung chuyển khoản (bắt buộc)"
            value={bookingCode}
            copyValue={bookingCode}
            copiedKey={copiedKey}
            onCopy={handleCopy}
          />
        </div>
      </div>
    </div>
  );
}