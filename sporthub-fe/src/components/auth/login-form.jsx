import { useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import AuthInput from "./auth-input";
import Button from "../ui/button";
import { useAuth } from "../../hooks/use-auth";

export default function LoginForm({
  onSwitchToRegister,
  defaultAccount = "",
  defaultMessage = "",
  defaultMessageType = "success",
}) {
  const { login } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", content: "" });
  
  const activeFeedback = feedback.content
    ? feedback
    : defaultMessage
      ? { type: defaultMessageType, content: defaultMessage }
      : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const formData = new FormData(e.currentTarget);
    const account = formData.get("account");
    const password = formData.get("password");

    setIsSubmitting(true);
    setFeedback({ type: "", content: "" });

    try {
      await Promise.all([
        login(account, password),
        new Promise((resolve) => setTimeout(resolve, 1000)),
      ]);
    } catch (error) {
      setFeedback({
        type: "error",
        content: error.message || "Đăng nhập thất bại.",
      });
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* 1. Ô nhập Tài khoản */}
      <AuthInput 
        key={defaultAccount}
        id="tai-khoan-dang-nhap"
        name="account"
        label="Tên đăng nhập hoặc Số điện thoại"
        autoComplete="username"
        defaultValue={defaultAccount}
      />

      {/* 2. Ô nhập Mật khẩu */}
      <div>
        <AuthInput 
          id="mat-khau-dang-nhap"
          name="password"
          type="password"
          label="Mật khẩu"
          autoComplete="current-password"
        />

        <div className="mt-2.5 flex justify-end">
          <button
            type="button"
            className="font-body text-xs font-semibold text-emerald hover:text-forest underline-offset-4 hover:underline cursor-pointer"
          >
            Quên mật khẩu?
          </button>
        </div>
      </div>

      {/* 3. Nút Đăng nhập */}
      <Button
        type="submit"
        size="lg"
        disabled={isSubmitting}
        className="mt-2 h-12 w-full shadow-xs"
      >
        {isSubmitting ? (
          <Loader2 size={22} className="animate-spin text-white" />
        ) : (
          <>
            <span>Đăng nhập</span>
            <ArrowRight
              size={17}
              className="text-champagne transition-transform duration-150 group-hover:translate-x-1"
            />
          </>
        )}
      </Button>

      {/* 4. Hộp thông báo kết quả */}
      {activeFeedback && (
        <div
          role={activeFeedback.type === "error" ? "alert" : "status"}
          className={`flex items-center justify-center rounded-xl p-3 text-center font-body text-xs sm:text-sm font-semibold transition-all ${
            activeFeedback.type === "error"
              ? "border border-red-500/30 bg-red-50 text-red-700"
              : activeFeedback.type === "info"
                ? "border border-champagne bg-[#FEF9EC] text-[#9A7414]"
                : "border border-emerald/35 bg-mint/50 text-forest"
          }`}
        >
          <span className="whitespace-pre-line leading-relaxed">
            {activeFeedback.content.replace(/([.!?])\s+/g, "$1\n")}
          </span>
        </div>
      )}

      {/* 5. Chuyển sang Đăng ký */}
      <div className="pt-2 text-center">
        <p className="font-body text-xs text-ink-muted">
          Chưa có tài khoản?{" "}
          <button
            type="button"
            onClick={onSwitchToRegister}
            className="font-semibold text-emerald hover:text-forest underline-offset-4 hover:underline cursor-pointer"
          >
            Đăng ký ngay
          </button>
        </p>
      </div>
    </form>
  );
}
