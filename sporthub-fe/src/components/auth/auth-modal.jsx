import { useState } from "react";
import { X } from "lucide-react";
import Modal from "../ui/modal";
import LoginForm from "./login-form";
import RegisterForm from "./register-form";

export default function AuthModal({
  isOpen,
  onClose,
  defaultMode = "login",
  notice = "",
}) {
  const [mode, setMode] = useState(defaultMode);
  const [suggestedAccount, setSuggestedAccount] = useState("");
  const [switchMessage, setSwitchMessage] = useState("");

  const isLoginMode = mode === "login";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="tieu-de-modal-auth"
      maxWidth="max-w-lg"
      panelClassName="rounded-3xl bg-pale-green shadow-[0_24px_60px_rgba(14,36,31,0.3)]"
      onAfterClose={() => {
        setMode(defaultMode);
        setSuggestedAccount("");
        setSwitchMessage("");
      }}
    >
      {/* 1. Header Modal */}
      <div className="bg-emerald px-7 py-6 text-white">
        <div className="flex items-center justify-between">
          <span className="font-logo text-xl bg-linear-to-r from-gold to-champagne bg-clip-text text-transparent">
            SPORTHUB
          </span>

          <button
            type="button"
            aria-label="Đóng cửa sổ"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-light-green transition-colors hover:bg-white/20 hover:text-champagne cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <h2
          id="tieu-de-modal-auth"
          className="mt-3 font-heading text-2xl sm:text-3xl font-bold uppercase tracking-wide text-white"
        >
          {isLoginMode ? "Đăng nhập tài khoản" : "Tạo tài khoản mới"}
        </h2>
        <p className="mt-1 font-body text-xs sm:text-sm text-pale-green/90">
          {isLoginMode
            ? "Đăng nhập để đặt lịch sân nhanh và theo dõi trạng thái giữ chỗ."
            : "Tham gia cộng đồng đặt sân bóng đá trực tuyến tại TP.HCM."}
        </p>
      </div>

      {/* 2. Thân Modal */}
      <div className="p-7 sm:p-8">
        {isLoginMode ? (
          <LoginForm
            defaultAccount={suggestedAccount}
            defaultMessage={switchMessage || notice}
            defaultMessageType={switchMessage ? "success" : "info"}
            onSwitchToRegister={() => {
              setSwitchMessage("");
              setMode("register");
            }}
          />
        ) : (
          <RegisterForm
            onSwitchToLogin={(newUsername, newMessage) => {
              if (newUsername) setSuggestedAccount(newUsername);
              if (newMessage) setSwitchMessage(newMessage);
              setMode("login");
            }}
          />
        )}
      </div>
    </Modal>
  );
}