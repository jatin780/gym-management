"use client";

import { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";

export default function PasswordInput({
  value,
  onChange,
  placeholder = "••••••••",
  required = false,
  minLength,
  className = "",
  showIcon = true,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      {showIcon && (
        <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
      )}
      <input
        type={visible ? "text" : "password"}
        required={required}
        minLength={minLength}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 ${
          showIcon ? "pl-10" : "pl-3.5"
        } pr-10 text-sm text-white placeholder-slate-500 focus:border-orange-500 focus:outline-none ${className}`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute right-3 top-2.5 text-slate-400 hover:text-white"
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}
