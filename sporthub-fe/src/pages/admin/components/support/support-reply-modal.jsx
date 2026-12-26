import { useState } from "react";
import {
  Building2,
  CheckCircle2,
  Loader2,
  Mail,
  MapPin,
  Phone,
  PhoneCall,
  Send,
  XCircle,
} from "lucide-react";
import Badge from "../../../../components/ui/badge";
import Button from "../../../../components/ui/button";
import FormInput from "../../../../components/ui/form-input";
import Modal from "../../../../components/ui/modal";

function getDeliveryHint(hasAccount, hasEmail) {
  if (hasAccount && hasEmail) {
    return "Phản hồi sẽ được gửi qua chuông thông báo trên web và hộp thư email.";
  }
  if (hasAccount) {
    return "Phản hồi sẽ được gửi trực tiếp qua chuông thông báo trên web.";
  }
  return "Phản hồi sẽ được gửi tới hộp thư email người gửi đã để lại.";
}

// ===== HỘP THOẠI XEM CHI TIẾT, PHẢN HỒI & DUYỆT CẤP SÂN MỚI =====
export default function SupportReplyModal({
  isOpen = false,
  ticket,
  submittingAction = "",
  error = "",
  onClose,
  onAfterClose,
  onSubmitReply,
  onApproveField,
}) {
  const [replyDraft, setReplyDraft] = useState(null);

  const isSubmitting = Boolean(submittingAction);
  const isApproving = submittingAction === "approve";
  const isReplying = submittingAction === "reply";

  const isOpenStatus = ticket?.status === "OPEN";
  const hasAccount = Boolean(ticket?.userId);
  const hasEmail = Boolean(ticket?.senderEmail);
  const canSendDirectReply = hasAccount || hasEmail;
  const hasNewField = ticket?.category === "ADD_FIELD" && Boolean(ticket?.newField);

  const replyValue = replyDraft ?? ticket?.adminReply ?? "";

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isSubmitting || !ticket) return;
    onSubmitReply(canSendDirectReply ? replyValue : "");
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      onAfterClose={() => {
        setReplyDraft(null);
        onAfterClose?.();
      }}
      closeDisabled={isSubmitting}
      labelledBy="admin-support-reply-modal-title"
      title={ticket?.subject || "Chi tiết yêu cầu hỗ trợ"}
      description={ticket ? `Gửi lúc ${ticket.createdAtLabel}` : ""}
      headerExtra={
        ticket && (
          <Badge tone={isOpenStatus ? "warning" : "success"} dot size="xs">
            {isOpenStatus ? "Chờ xử lý" : "Đã xử lý"}
          </Badge>
        )
      }
      maxWidth="max-w-xl"
    >
      {ticket && (
        <form onSubmit={handleSubmit} className="space-y-3.5 p-5 sm:p-6">
          {/* Khối 1: Thông tin người gửi & ghi chú */}
          <div className="rounded-xl border border-light-green bg-page p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-body text-sm font-bold text-forest">{ticket.senderName}</span>
                {ticket.senderUsername && (
                  <span className="font-body text-xs font-semibold text-emerald">
                    @{ticket.senderUsername}
                  </span>
                )}
                <Badge tone={ticket.roleMeta.tone} size="xs">{ticket.roleMeta.label}</Badge>
              </div>
              <Badge tone={ticket.categoryMeta.tone} size="xs">{ticket.categoryMeta.label}</Badge>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-body text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Phone className="size-3.5 text-emerald" aria-hidden="true" />
                <span>{ticket.senderPhone}</span>
              </span>
              {hasEmail ? (
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="size-3.5 text-emerald" aria-hidden="true" />
                  <span>{ticket.senderEmail}</span>
                </span>
              ) : (
                <span className="italic text-ink-muted/75">Không để lại email</span>
              )}
            </div>

            <p className="mt-2.5 border-t border-light-green/80 pt-2.5 font-body text-sm leading-relaxed text-ink whitespace-pre-line">
              {ticket.content}
            </p>
          </div>

          {/* Khối 2 (Riêng ADD_FIELD): Thẻ thông tin sân đăng ký mở thêm */}
          {hasNewField && (
            <div className="rounded-xl border border-emerald/30 bg-pale-green/55 p-3.5">
              <p className="font-body text-[11px] font-bold uppercase tracking-wider text-emerald">
                Thông tin sân đăng ký mở thêm
              </p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-body text-sm font-bold text-forest">
                  <Building2 className="size-4 shrink-0 text-emerald" aria-hidden="true" />
                  <span>{ticket.newField.name}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-body text-xs font-semibold text-forest tabular-nums">
                  <Phone className="size-3.5 text-emerald" aria-hidden="true" />
                  <span>Hotline: {ticket.newField.phone}</span>
                </span>
              </div>
              <p className="mt-1.5 flex items-start gap-2 font-body text-xs leading-relaxed text-ink">
                <MapPin className="mt-0.5 size-3.5 shrink-0 text-emerald" aria-hidden="true" />
                <span>
                  {ticket.newField.streetAddress}, {ticket.newField.ward}
                  {ticket.newField.legacyArea ? ` (${ticket.newField.legacyArea})` : ""}, TP.HCM
                </span>
              </p>
            </div>
          )}

          {/* Khối 3: Ô phản hồi / kết quả xử lý */}
          {hasNewField ? (
            isOpenStatus ? (
              <div className="space-y-1.5">
                <FormInput
                  id="admin-support-reject-reason"
                  label="Lý do từ chối (chỉ nhập khi không duyệt cấp sân)"
                  rows={2}
                  showOptional={false}
                  disabled={isSubmitting}
                  value={replyValue}
                  onChange={(e) => setReplyDraft(e.target.value)}
                  placeholder="Nếu đồng ý mở sân, bấm trực tiếp nút Duyệt cấp sân bên dưới..."
                />
                <p className="font-body text-xs text-ink-muted">
                  Khi bấm Duyệt cấp sân, hệ thống tự tạo sân ở trạng thái Chờ duyệt để Chủ sân thiết lập sân con & bảng giá.
                </p>
              </div>
            ) : (
              ticket.adminReply && (
                <div className="rounded-xl border border-light-green bg-white px-3.5 py-2.5">
                  <p className="font-body text-xs font-bold text-forest">Kết quả đã xử lý</p>
                  <p className="mt-1 font-body text-xs leading-relaxed text-ink whitespace-pre-line">
                    {ticket.adminReply}
                  </p>
                </div>
              )
            )
          ) : canSendDirectReply ? (
            <div className="space-y-1.5">
              <FormInput
                id="admin-support-reply-input"
                label={isOpenStatus ? "Nội dung phản hồi" : "Nội dung đã phản hồi"}
                rows={4}
                showOptional={false}
                disabled={isSubmitting}
                value={replyValue}
                onChange={(e) => setReplyDraft(e.target.value)}
                placeholder="Nhập câu trả lời... (hoặc để trống và bấm Đã xử lý qua ĐT nếu bạn đã trao đổi trực tiếp qua điện thoại)."
              />
              <p className="font-body text-xs text-ink-muted">
                {getDeliveryHint(hasAccount, hasEmail)}
              </p>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-3 font-body text-xs leading-relaxed text-forest">
              <PhoneCall className="mt-0.5 size-4 shrink-0 text-amber-700" aria-hidden="true" />
              <span>
                Người gửi chưa có tài khoản và không để lại email. Vui lòng trao đổi trực tiếp qua số{" "}
                <strong className="tabular-nums">{ticket.senderPhone}</strong>, sau đó xác nhận đã xử lý.
              </span>
            </div>
          )}

          {!isOpenStatus && ticket.resolvedAt && (
            <p className="font-body text-xs text-ink-muted tabular-nums">
              {ticket.adminReply
                ? `Đã xử lý lúc ${ticket.resolvedAtLabel}.`
                : `Đã xác nhận xử lý qua điện thoại lúc ${ticket.resolvedAtLabel}.`}
            </p>
          )}

          {error && (
            <p role="alert" className="font-body text-xs font-semibold text-red-600">
              {error}
            </p>
          )}

          {/* Khối 4: Thanh nút hành động */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-light-green pt-3.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isSubmitting}
              onClick={onClose}
            >
              Đóng
            </Button>

            {hasNewField ? (
              isOpenStatus && (
                <>
                  <Button
                    type="submit"
                    variant="dangerSoft"
                    size="sm"
                    disabled={isSubmitting || !replyValue.trim()}
                  >
                    {isReplying ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                        <span>Đang từ chối...</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="size-3.5" aria-hidden="true" />
                        <span>Từ chối yêu cầu</span>
                      </>
                    )}
                  </Button>

                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={isSubmitting}
                    onClick={onApproveField}
                  >
                    {isApproving ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                        <span>Đang cấp sân...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="size-3.5" aria-hidden="true" />
                        <span>Duyệt cấp sân</span>
                      </>
                    )}
                  </Button>
                </>
              )
            ) : canSendDirectReply ? (
              <>
                {isOpenStatus && (
                  <Button
                    type="button"
                    variant="successOutline"
                    size="sm"
                    disabled={isSubmitting}
                    onClick={() => onSubmitReply("")}
                  >
                    <CheckCircle2 className="size-3.5" aria-hidden="true" />
                    <span>Đã xử lý qua ĐT</span>
                  </Button>
                )}
                <Button type="submit" size="sm" disabled={isSubmitting || !replyValue.trim()}>
                  {isReplying ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                      <span>Đang gửi...</span>
                    </>
                  ) : (
                    <>
                      <Send className="size-3.5" aria-hidden="true" />
                      <span>{isOpenStatus ? "Gửi phản hồi" : "Cập nhật phản hồi"}</span>
                    </>
                  )}
                </Button>
              </>
            ) : (
              isOpenStatus && (
                <Button type="submit" size="sm" disabled={isSubmitting}>
                  {isReplying ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                      <span>Đang lưu...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="size-3.5" aria-hidden="true" />
                      <span>Đánh dấu đã xử lý</span>
                    </>
                  )}
                </Button>
              )
            )}
          </div>
        </form>
      )}
    </Modal>
  );
}