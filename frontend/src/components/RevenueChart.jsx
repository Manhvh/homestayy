import React, { useState, useMemo } from "react";

const formatShortMoney = (value) => {
  const n = Number(value) || 0;
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)} tỷ`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)} tr`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}k`;
  return String(n);
};

const RevenueChart = ({
  data = [],
  currency = "VNĐ",
  title = "Doanh thu 6 tháng gần nhất",
  subtitle = "Thống kê doanh thu thực nhận từ các đơn đặt phòng đã xác nhận",
  onExportCsv,
  exportLabel = "Xuất CSV",
}) => {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const safeData = useMemo(() => (Array.isArray(data) ? data : []), [data]);

  const { maxRevenue, total6mRevenue, total6mConfirmed, total6mPaid } = useMemo(() => {
    const maxVal = safeData.reduce((m, item) => Math.max(m, Number(item.revenue) || 0), 0);
    const totalRev = safeData.reduce((s, item) => s + (Number(item.revenue) || 0), 0);
    const totalConf = safeData.reduce((s, item) => s + (Number(item.confirmedBookings) || 0), 0);
    const totalPaid = safeData.reduce((s, item) => s + (Number(item.paidRevenue) || 0), 0);
    return {
      maxRevenue: maxVal > 0 ? maxVal : 1_000_000,
      total6mRevenue: totalRev,
      total6mConfirmed: totalConf,
      total6mPaid: totalPaid,
    };
  }, [safeData]);

  const yTicks = [1, 0.75, 0.5, 0.25, 0];

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
      {/* TailAdmin Card Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
          <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-lg bg-[#ECF3FF] px-3 py-1.5 text-xs font-semibold text-[#465FFF]">
            6 tháng: {total6mRevenue.toLocaleString("vi-VN")} {currency}
          </span>
          {typeof onExportCsv === "function" && (
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-gray-300 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 shadow-[0_1px_2px_rgba(16,24,40,0.05)] hover:bg-gray-50 transition cursor-pointer"
            >
              <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" strokeWidth={1.7} viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              <span>{exportLabel}</span>
            </button>
          )}
        </div>
      </div>

      {/* TailAdmin Subtle Metric Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
          <p className="text-xs font-medium text-gray-500">Tổng doanh thu 6 tháng</p>
          <p className="text-base font-bold text-gray-800 mt-0.5">
            {total6mRevenue.toLocaleString("vi-VN")} {currency}
          </p>
        </div>
        <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
          <p className="text-xs font-medium text-gray-500">Đã thanh toán VNPay</p>
          <p className="text-base font-bold text-green-600 mt-0.5">
            {total6mPaid.toLocaleString("vi-VN")} {currency}
          </p>
        </div>
        <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
          <p className="text-xs font-medium text-gray-500">Đơn đã duyệt (6 tháng)</p>
          <p className="text-base font-bold text-[#465FFF] mt-0.5">{total6mConfirmed} đơn xác nhận</p>
        </div>
      </div>

      {/* TailAdmin Vertical Pill Bar Chart (#7592FF -> #465FFF) */}
      {safeData.length === 0 ? (
        <div className="py-12 text-center text-sm text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-200">
          Chưa có dữ liệu thống kê doanh thu 6 tháng gần nhất.
        </div>
      ) : (
        <div className="relative pt-5">
          <div className="flex gap-3">
            {/* Y-Axis Labels */}
            <div className="hidden sm:flex flex-col justify-between h-52 text-[11px] font-medium text-gray-400 text-right pr-1 select-none w-14 shrink-0">
              {yTicks.map((ratio, idx) => (
                <span key={idx}>{formatShortMoney(maxRevenue * ratio)}</span>
              ))}
            </div>

            {/* Grid & Bars */}
            <div className="relative flex-1 h-52">
              {/* Hairline Horizontal Gridlines */}
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                {yTicks.map((_, idx) => (
                  <div
                    key={idx}
                    className={`w-full border-t ${
                      idx === yTicks.length - 1 ? "border-gray-200" : "border-gray-100"
                    }`}
                  />
                ))}
              </div>

              {/* Bars */}
              <div className="relative z-10 h-full grid grid-cols-6 gap-2 sm:gap-5 items-end px-1 sm:px-3">
                {safeData.map((item, idx) => {
                  const rev = Number(item.revenue) || 0;
                  const paidRev = Number(item.paidRevenue) || 0;
                  const heightPct = rev > 0 ? Math.max(6, Math.round((rev / maxRevenue) * 100)) : 0;
                  const paidPct = rev > 0 ? Math.min(100, Math.round((paidRev / rev) * 100)) : 0;
                  const isHovered = hoveredIdx === idx;

                  return (
                    <div
                      key={item.key || idx}
                      className="relative h-full flex flex-col items-center justify-end group"
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                    >
                      {/* Hover Tooltip */}
                      {isHovered && (
                        <div className="absolute -top-20 left-1/2 -translate-x-1/2 z-30 w-48 bg-[#101828] text-white rounded-xl p-3 shadow-xl text-xs pointer-events-none">
                          <p className="font-semibold text-[#9CB9FF] border-b border-white/10 pb-1 mb-1.5">
                            Tháng {item.month}
                          </p>
                          <div className="flex justify-between gap-2">
                            <span className="text-gray-300">Doanh thu:</span>
                            <span className="font-semibold">{rev.toLocaleString("vi-VN")} {currency}</span>
                          </div>
                          <div className="flex justify-between gap-2 mt-0.5">
                            <span className="text-gray-300">VNPay:</span>
                            <span className="text-green-400 font-semibold">{paidRev.toLocaleString("vi-VN")}</span>
                          </div>
                          <div className="flex justify-between gap-2 mt-0.5">
                            <span className="text-gray-300">Đơn duyệt:</span>
                            <span className="font-semibold">
                              {item.confirmedBookings || 0} / {item.totalBookings || 0}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Value Label above bar */}
                      <span className="text-[11px] font-medium text-gray-500 mb-1.5 whitespace-nowrap">
                        {rev > 0 ? formatShortMoney(rev) : "0"}
                      </span>

                      {/* TailAdmin Rounded Pill Column */}
                      <div className="w-full max-w-[34px] h-full flex items-end justify-center">
                        <div
                          className="relative w-full rounded-t-lg transition-all duration-300 overflow-hidden cursor-pointer"
                          style={{
                            height: `${heightPct}%`,
                            minHeight: rev > 0 ? "8px" : "2px",
                            background: isHovered
                              ? "linear-gradient(180deg, #465FFF 0%, #2A31D8 100%)"
                              : "linear-gradient(180deg, #7592FF 0%, #465FFF 100%)",
                          }}
                        >
                          {paidPct > 0 && (
                            <div
                              className="absolute bottom-0 left-0 right-0 bg-emerald-300/35 border-t border-white/50"
                              style={{ height: `${paidPct}%` }}
                              title={`Tỷ trọng VNPay: ${paidPct}%`}
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* X-Axis Month Labels */}
          <div className="flex gap-3 mt-3">
            <div className="hidden sm:block w-14 shrink-0" />
            <div className="flex-1 grid grid-cols-6 gap-2 sm:gap-5 px-1 sm:px-3 text-center">
              {safeData.map((item, idx) => (
                <div key={item.key || idx} className="leading-tight">
                  <p className="text-xs font-medium text-gray-700">{item.label || item.month}</p>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    {item.confirmedBookings || 0} đơn
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center justify-end gap-4 mt-4 pt-3 border-t border-gray-100 text-xs text-gray-500">
            <div className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-sm"
                style={{ background: "linear-gradient(180deg, #7592FF 0%, #465FFF 100%)" }}
              />
              <span>Doanh thu xác nhận</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-sm bg-emerald-400/60 border border-emerald-500" />
              <span>Tỷ trọng VNPay</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RevenueChart;
