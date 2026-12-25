import { useState } from "react";
import { CheckCircle2, Loader2, Mail, Phone, PhoneCall, Send } from "lucide-react";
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

// ===== HỘP THOẠI XEM CHI TIẾT & XỬ LÝ YÊU CẦU HỖ TRỢ =====
export default function SupportReplyModal({
  isOpen = false,
  ticket,
  isSubmitting = false,
  error = "",
  onClose,
  onAfterClose,
  onSubmitReply,
}) {
  const [replyDraft, setReplyDraft] = useState(null);

  const isOpenStatus = ticket?.status === "OPEN";
  const hasAccount = Boolean(ticket?.userId);
  const hasEmail = Boolean(ticket?.senderEmail);
  const canSendDirectReply = hasAccount || hasEmail;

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
        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {/* Khối 1: Thông tin người gửi & nội dung */}
          <div className="rounded-xl border border-light-green bg-page p-4">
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

            <p className="mt-3 border-t border-light-green/80 pt-3 font-body text-sm leading-relaxed text-ink whitespace-pre-line">
              {ticket.content}
            </p>
          </div>

          {/* Khối 2: Tách rõ trường hợp có kênh nhận phản hồi vs chỉ liên hệ qua SĐT */}
          {canSendDirectReply ? (
            <div className="space-y-1.5">
              <FormInput
                id="admin-support-reply-input"
                label={isOpenStatus ? "Nội dung phản hồi" : "Nội dung đã phản hồi"}
                rows={4}
                showOptional={false}
                disabled={isSubmitting}
                value={replyValue}
                onChange={(e) => setReplyDraft(e.target.value)}
                placeholder="Nhập câu trả lời... (hoặc để trống và bấm Đã liên hệ nếu bạn đã trao đổi trực tiếp qua điện thoại)."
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
                ? `Đã gửi phản hồi lúc ${ticket.resolvedAtLabel}.`
                : `Đã xác nhận xử lý qua điện thoại lúc ${ticket.resolvedAtLabel}.`}
            </p>
          )}

          {error && (
            <p role="alert" className="font-body text-xs font-semibold text-red-600">
              {error}
            </p>
          )}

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

            {canSendDirectReply ? (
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
                  {isSubmitting ? (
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
                  {isSubmitting ? (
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