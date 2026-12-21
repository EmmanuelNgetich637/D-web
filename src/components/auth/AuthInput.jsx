
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

export default function AuthInput({
  label,
  type = "text",
  placeholder,
  value,
  onChange,
  required = true,
  maxLength,
}) {
  const [visible, setVisible] = useState(false);

  const isPassword = type === "password";

  return (
    <div className="auth-field">
      <label>{label}</label>

      <div className="auth-input-wrapper">
        <input
          type={isPassword && !visible ? "password" : "text"}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          required={required}
          maxLength={maxLength}
        />

        {isPassword && (
          <button
            type="button"
            className="password-toggle"
            onClick={() => setVisible(!visible)}
            aria-label={visible ? "Masquer le code" : "Afficher le code"}
          >
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
    </div>
  );
}
