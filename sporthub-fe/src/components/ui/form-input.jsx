import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

// ===== Ô NHẬP LIỆU DÙNG CHUNG CHO FORM NỀN TRẮNG (HỖ TRỢ INPUT, PASSWORD & TEXTAREA) =====
export default function FormInput({
  id,
  label,
  type = "text",
  rows,
  required = false,
  showOptional = true,
  icon: Icon,
  error = "",
  ...inputProps
}) {
  const [showPassword, setShowPassword] = useState(false);
  const isTextarea = typeof rows === "number" && rows > 0;
  const isPassword = !isTextarea && type === "password";
  const inputType = isPassword && showPassword ? "text" : type;

  const borderStateClass = error
    ? "border-red-500 focus:border-red-600 focus:ring-red-500/20"
    : "border-light-green hover:border-soft-green focus:border-emerald focus:ring-emerald/20";

  return (
    <div>
      {label && (
        <label htmlFor={id} className="mb-1.5 block font-body text-xs font-bold text-forest">
          {label}{" "}
          {required ? (
            <span className="text-red-500">*</span>
          ) : (
            showOptional && (
              <span className="font-medium text-ink-muted">(không bắt buộc)</span>
            )
          )}
        </label>
      )}

      {isTextarea ? (
        <textarea
          id={id}
          rows={rows}
          className={`w-full resize-none rounded-xl border bg-white px-3.5 py-2.5 font-body text-base sm:text-sm font-medium text-ink transition-colors placeholder:text-ink-muted/55 focus:outline-none focus:ring-2 disabled:bg-page ${borderStateClass}`}
          {...inputProps}
        />
      ) : (
        <div className="relative">
          {Icon && (
            <Icon
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
            />
          )}

          <input
            id={id}
            type={inputType}
            className={`h-11 w-full rounded-xl border bg-white font-body text-base sm:text-sm font-medium text-ink transition-colors placeholder:text-ink-muted/55 focus:outline-none focus:ring-2 disabled:bg-page ${
              Icon ? "pl-10" : "pl-3.5"
            } ${isPassword ? "pr-11" : "pr-3.5"} ${borderStateClass}`}
            {...inputProps}
          />

          {isPassword && (
            <button
              type="button"
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-1 top-1/2 -translate-y-1/2 flex size-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:text-forest cursor-pointer"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          )}
        </div>
      )}

      {error && (
        <p className="mt-1 font-body text-xs font-semibold text-red-600">{error}</p>
      )}
    </div>
  );
}