import React from "react";

const BrandLogo = ({ variant = "light", compact = false, className = "" }) => {
  const isLight = variant === "light";

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {/* Custom Architectural M-Roof Monogram */}
      <span
        className={`w-9 h-9 rounded-[8px] flex items-center justify-center shrink-0 transition-transform duration-200 ${
          isLight
            ? "bg-white/15 border border-white/25 shadow-xs"
            : "bg-[#003B95] shadow-xs"
        }`}
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M5.5 16.2L18 6.5L30.5 16.2"
            stroke="#FFB700"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M9.5 28.5V16.8L18 23.4L26.5 16.8V28.5"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="13.8" r="1.8" fill="#FFB700" />
        </svg>
      </span>

      {/* Crisp Wordmark */}
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="flex items-baseline tracking-tight">
            <span
              className={`text-[19px] sm:text-[21px] font-extrabold ${
                isLight ? "text-white" : "text-[#003B95]"
              }`}
            >
              ManhV
            </span>
            <span
              className={`text-[19px] sm:text-[21px] font-bold ${
                isLight ? "text-[#FFB700]" : "text-[#006CE4]"
              }`}
            >
              Homestay
            </span>
          </span>
        </span>
      )}
    </span>
  );
};

export default BrandLogo;
