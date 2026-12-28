import React from "react";

/**
 * TailAdmin KPI Metric Card
 * Exact anatomy: rounded-2xl border-gray-200 bg-white, 48x48 rounded-xl bg-gray-100 icon box,
 * bottom label + bold value on left, semantic pill badge on right.
 */
export const TailAdminKpiCard = ({
  icon,
  label,
  value,
  badgeText,
  badgeTone = "success", // "success" | "warning" | "danger" | "brand" | "neutral"
  subtext,
}) => {
  const toneClass = {
    success: "bg-green-50 text-green-600",
    warning: "bg-amber-50 text-amber-600",
    danger: "bg-red-50 text-red-600",
    brand: "bg-[#ECF3FF] text-[#465FFF]",
    neutral: "bg-gray-100 text-gray-600",
  }[badgeTone] || "bg-gray-100 text-gray-600";

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 md:p-6 transition-shadow hover:shadow-[0_4px_16px_rgba(16,24,40,0.05)]">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 text-gray-800">
        {icon}
      </div>

      <div className="mt-5 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <span className="text-sm text-gray-500">{label}</span>
          <h4 className="mt-1.5 text-2xl font-bold tracking-tight text-gray-800 truncate">
            {value}
          </h4>
          {subtext && (
            <p className="mt-1 text-xs text-gray-400 truncate">{subtext}</p>
          )}
        </div>

        {badgeText && (
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${toneClass}`}
          >
            {badgeText}
          </span>
        )}
      </div>
    </div>
  );
};

/**
 * TailAdmin 2-Tone Semi-Circular Target Gauge Card
 * Outer rounded-2xl bg-gray-100 border-gray-200 wrapping upper white card with 180° SVG arc
 * (#9CB9FF -> #465FFF) and 3-column lower summary strip with vertical hairlines.
 */
export const TailAdminTargetGauge = ({
  title,
  subtitle,
  percentage = 0,
  badgeText,
  caption,
  metrics = [], // [{ label, value, tone }]
}) => {
  const clamped = Math.max(0, Math.min(100, Number(percentage) || 0));
  const radius = 84;
  const circumference = Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-gray-200 bg-gray-100">
      {/* Upper White Surface */}
      <div className="rounded-2xl bg-white px-5 pt-5 pb-6 sm:px-6 sm:pt-6 shadow-[0_1px_3px_rgba(16,24,40,0.04)]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
            {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
          </div>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] text-gray-400">
            <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="5" r="1.6" />
              <circle cx="12" cy="12" r="1.6" />
              <circle cx="12" cy="19" r="1.6" />
            </svg>
          </span>
        </div>

        {/* 180-degree Radial Arc Gauge */}
        <div className="relative mx-auto mt-4 flex max-w-[260px] flex-col items-center">
          <svg viewBox="0 0 220 128" className="w-full overflow-visible" aria-hidden="true">
            <defs>
              <linearGradient id="tailadminGaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#9CB9FF" />
                <stop offset="100%" stopColor="#465FFF" />
              </linearGradient>
            </defs>
            {/* Background track arc */}
            <path
              d="M 26 110 A 84 84 0 0 1 194 110"
              fill="none"
              stroke="#E4E7EC"
              strokeWidth="12"
              strokeLinecap="round"
            />
            {/* Active gradient progress arc */}
            <path
              d="M 26 110 A 84 84 0 0 1 194 110"
              fill="none"
              stroke="url(#tailadminGaugeGrad)"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: "stroke-dashoffset 0.7s ease-out" }}
            />
          </svg>

          <div className="-mt-14 text-center">
            <p className="text-3xl font-bold tracking-tight text-gray-800">
              {clamped.toFixed(1)}%
            </p>
            {badgeText && (
              <span className="mt-1.5 inline-block rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-green-600">
                {badgeText}
              </span>
            )}
          </div>
        </div>

        {caption && (
          <p className="mx-auto mt-5 max-w-[360px] text-center text-sm text-gray-500 leading-relaxed">
            {caption}
          </p>
        )}
      </div>

      {/* Lower Gray-100 3-Column Summary Strip */}
      <div className="flex items-center justify-center gap-4 px-5 py-4 sm:gap-6 sm:py-5">
        {metrics.map((m, idx) => (
          <React.Fragment key={m.label}>
            {idx > 0 && <div className="h-7 w-px bg-gray-200 shrink-0" />}
            <div className="text-center min-w-0 flex-1">
              <p className="mb-1 text-xs text-gray-500 truncate">{m.label}</p>
              <p
                className={`text-sm sm:text-base font-semibold truncate ${
                  m.tone === "success"
                    ? "text-green-600"
                    : m.tone === "brand"
                    ? "text-[#465FFF]"
                    : "text-gray-800"
                }`}
              >
                {m.value}
              </p>
            </div>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};
