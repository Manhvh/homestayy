import React, { useState, useEffect, useMemo, useCallback } from "react";
import Pagination from "../../components/Pagination";
import RevenueChart from "../../components/RevenueChart";
import { TailAdminKpiCard, TailAdminTargetGauge } from "../../components/dashboard/TailAdminWidgets";
import { useAppContext } from "../../context/AppContext";
import { downloadCsv } from "../../utils/csvExport";
import { isBookingPastCheckOut } from "../../utils/formatters";

const PAGE_SIZE = 10;

const formatCompactMoney = (val) => {
  const n = Number(val) || 0;
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)} tỷ`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)} tr`;
  return n.toLocaleString("vi-VN");
};

const Dashboard = () => {
  const { currency, user, getToken, toast, axios } = useAppContext();

  const [dashboardData, setDashboardData] = useState({
    bookings: [],
    totalBookings: 0,
    confirmedBookings: 0,
    totalRevenue: 0,
    commissionRate: 0.08,
    platformCommission: 0,
    ownerRevenue: 0,
    paidRevenue: 0,
    monthlyRevenue: [],
  });

  const [loading, setLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [actionBookingId, setActionBookingId] = useState(null);

  const [filterBookingCode, setFilterBookingCode] = useState("");
  const [filterUsername, setFilterUsername] = useState("");
  const [filterPhone, setFilterPhone] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const token = await getToken();
      const { data } = await axios.get("/api/bookings/hotel", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (data.success) {
        setDashboardData({
          bookings: data.dashboardData?.bookings || [],
          totalBookings: data.dashboardData?.totalBookings || 0,
          confirmedBookings: data.dashboardData?.confirmedBookings || 0,
          totalRevenue: data.dashboardData?.totalRevenue || 0,
          commissionRate: data.dashboardData?.commissionRate ?? 0.08,
          platformCommission: data.dashboardData?.platformCommission || 0,
          ownerRevenue: data.dashboardData?.ownerRevenue || 0,
          paidRevenue: data.dashboardData?.paidRevenue || 0,
          monthlyRevenue: data.dashboardData?.monthlyRevenue || [],
        });
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  }, [axios, getToken, toast]);

  const handleUpdateStatus = async (bookingId, status) => {
    if (isLoading) return;
    try {
      setIsLoading(true);
      setActionBookingId(bookingId);
      const token = await getToken();
      const { data } = await axios.put(
        `/api/bookings/${bookingId}/status`,
        { status },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (data.success) {
        toast.success(data.message);
        fetchDashboardData();
      } else {
        toast.error(data.message);
        fetchDashboardData();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
      fetchDashboardData();
    } finally {
      setIsLoading(false);
      setActionBookingId(null);
    }
  };

  const handleMarkRefunded = async (bookingId) => {
    if (isLoading) return;
    if (!window.confirm("Xác nhận đã hoàn tiền VNPay cho đơn đặt phòng này?")) return;
    try {
      setIsLoading(true);
      setActionBookingId(bookingId);
      const token = await getToken();
      const { data } = await axios.put(
        `/api/bookings/${bookingId}/refund`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (data.success) {
        toast.success(data.message);
        fetchDashboardData();
      } else {
        toast.error(data.message);
        fetchDashboardData();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
      fetchDashboardData();
    } finally {
      setIsLoading(false);
      setActionBookingId(null);
    }
  };

  const handleSendMail = async (bookingId) => {
    if (isLoading) return;
    try {
      setIsLoading(true);
      setActionBookingId(bookingId);
      const token = await getToken();
      const { data } = await axios.post(
        `/api/bookings/${bookingId}/send-mail`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (data.success) {
        toast.success(data.message);
        fetchDashboardData();
      } else {
        toast.error(data.message);
        fetchDashboardData();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
      fetchDashboardData();
    } finally {
      setIsLoading(false);
      setActionBookingId(null);
    }
  };

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user, fetchDashboardData]);

  const pendingCount = dashboardData.bookings.filter((b) => b.status === "pending").length;
  const confirmRate =
    dashboardData.totalBookings > 0
      ? (dashboardData.confirmedBookings / dashboardData.totalBookings) * 100
      : 0;

  const hasActiveFilter =
    filterBookingCode.trim() !== "" ||
    filterUsername.trim() !== "" ||
    filterPhone.trim() !== "" ||
    filterStatus !== "all";

  const handleResetFilters = () => {
    setFilterBookingCode("");
    setFilterUsername("");
    setFilterPhone("");
    setFilterStatus("all");
  };

  const filteredBookings = useMemo(() => {
    const codeQuery = filterBookingCode.trim().replace(/^#/, "").toLowerCase();
    const nameQuery = filterUsername.trim().toLowerCase();
    const phoneQuery = filterPhone.trim().toLowerCase();

    return dashboardData.bookings.filter((item) => {
      const itemCode = String(item.bookingCode || item.id || item._id || "").toLowerCase();
      const itemName = String(item.user?.username || "").toLowerCase();
      const itemPhone = String(item.user?.phone || "").toLowerCase();

      if (codeQuery && !itemCode.includes(codeQuery)) return false;
      if (nameQuery && !itemName.includes(nameQuery)) return false;
      if (phoneQuery && !itemPhone.includes(phoneQuery)) return false;
      if (filterStatus !== "all" && item.status !== filterStatus) return false;
      return true;
    });
  }, [dashboardData.bookings, filterBookingCode, filterUsername, filterPhone, filterStatus]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterBookingCode, filterUsername, filterPhone, filterStatus]);

  const paginatedBookings = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    return filteredBookings.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredBookings, currentPage]);

  const commissionPct = Math.round((dashboardData.commissionRate ?? 0.08) * 100);

  const handleExportCsv = () => {
    const todayStr = new Date().toISOString().split("T")[0];
    const headers = [
      "Mã đơn",
      "Khách hàng",
      "Email",
      "Số điện thoại",
      "Loại phòng",
      "Số khách",
      "Ngày nhận phòng",
      "Ngày trả phòng",
      `Tổng tiền (${currency})`,
      `Phí sàn ${commissionPct}% (${currency})`,
      `Thực nhận (${currency})`,
      "Trạng thái đơn",
      "Phương thức thanh toán",
      "Trạng thái thanh toán",
      "Mã giao dịch VNPay",
      "Ngày đặt",
    ];

    const rows = filteredBookings.map((b) => {
      const total = Number(b.totalPrice) || 0;
      const fee = b.status === "confirmed" ? Math.round(total * dashboardData.commissionRate) : 0;
      const net = b.status === "confirmed" ? total - fee : 0;
      return [
        `#${b.bookingCode || b.id}`,
        b.user?.username || "Khách hàng",
        b.user?.email || "",
        b.user?.phone || "",
        b.room?.roomType || "Phòng tiêu chuẩn",
        b.guests || 1,
        b.checkInDate ? new Date(b.checkInDate).toLocaleDateString("vi-VN") : "",
        b.checkOutDate ? new Date(b.checkOutDate).toLocaleDateString("vi-VN") : "",
        total,
        fee,
        net,
        b.status === "confirmed" ? "Đã duyệt" : b.status === "cancelled" ? "Đã hủy" : "Chờ duyệt",
        b.paymentMethod === "VNPay" ? "Thanh toán trực tuyến VNPay" : "Thanh toán tại Homestay",
        b.isPaid ? "Đã thanh toán" : "Chưa thanh toán",
        b.transactionRef || "",
        b.createdAt ? new Date(b.createdAt).toLocaleString("vi-VN") : "",
      ];
    });

    downloadCsv({
      filename: `bao-cao-homestay-${todayStr}.csv`,
      headers,
      rows,
    });
    toast.success("Đã xuất báo cáo CSV thành công!");
  };

  return (
    <div className="space-y-6 pb-8">
      {/* TailAdmin 12-Column Top Grid */}
      <div className="grid grid-cols-12 gap-4 md:gap-6">
        {/* Left 7 Columns: 2x2 TailAdmin KPI Cards + 6-Month Revenue Chart */}
        <div className="col-span-12 space-y-6 xl:col-span-7">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6">
            <TailAdminKpiCard
              label="Tổng đơn đặt phòng"
              value={dashboardData.totalBookings}
              subtext={`${dashboardData.confirmedBookings} đơn đã xác nhận`}
              badgeText="Homestay"
              badgeTone="brand"
              icon={
                <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              }
            />

            <TailAdminKpiCard
              label="Đơn chờ duyệt"
              value={pendingCount}
              subtext="Cần chủ nhà xác nhận sớm"
              badgeText={pendingCount > 0 ? "Cần xử lý" : "Đã xong"}
              badgeTone={pendingCount > 0 ? "warning" : "success"}
              icon={
                <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              }
            />

            <TailAdminKpiCard
              label={`Thực nhận (sau phí sàn ${commissionPct}%)`}
              value={`${formatCompactMoney(dashboardData.ownerRevenue)} ${currency}`}
              subtext={`Doanh thu ${formatCompactMoney(dashboardData.totalRevenue)} · Phí sàn ${formatCompactMoney(dashboardData.platformCommission)} ${currency}`}
              badgeText="Thực nhận"
              badgeTone="success"
              icon={
                <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              }
            />

            <TailAdminKpiCard
              label="Đã thu qua VNPay"
              value={`${formatCompactMoney(dashboardData.paidRevenue)} ${currency}`}
              subtext="Thanh toán trực tuyến xác thực"
              badgeText="VNPay"
              badgeTone="success"
              icon={
                <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                </svg>
              }
            />
          </div>

          <RevenueChart
            data={dashboardData.monthlyRevenue}
            currency={currency}
            title="Doanh thu Homestay (6 tháng gần nhất)"
            subtitle="Thống kê doanh thu các đơn đã xác nhận và tỷ trọng VNPay theo từng tháng"
            onExportCsv={handleExportCsv}
            exportLabel="Xuất CSV"
          />
        </div>

        {/* Right 5 Columns: TailAdmin 2-Tone Performance Target Gauge */}
        <div className="col-span-12 xl:col-span-5">
          <TailAdminTargetGauge
            title="Hiệu suất xác nhận đơn"
            subtitle="Tỷ lệ đơn đặt phòng được phê duyệt trên tổng lượt đặt"
            percentage={confirmRate}
            badgeText={`${dashboardData.confirmedBookings} / ${dashboardData.totalBookings} đơn`}
            caption={`Bạn đã ghi nhận ${Number(dashboardData.totalRevenue).toLocaleString("vi-VN")} ${currency} doanh thu từ các đơn đã xác nhận, trong đó ${Number(dashboardData.paidRevenue).toLocaleString("vi-VN")} ${currency} đã thanh toán trực tuyến qua VNPay. Sau khi trừ phí sàn ${commissionPct}% (${Number(dashboardData.platformCommission).toLocaleString("vi-VN")} ${currency}), bạn thực nhận ${Number(dashboardData.ownerRevenue).toLocaleString("vi-VN")} ${currency}.`}
            metrics={[
              {
                label: "Thực nhận",
                value: `${formatCompactMoney(dashboardData.ownerRevenue)} đ`,
                tone: "success",
              },
              {
                label: `Phí sàn (${commissionPct}%)`,
                value: `${formatCompactMoney(dashboardData.platformCommission)} đ`,
                tone: "default",
              },
              {
                label: "Chờ duyệt",
                value: `${pendingCount} đơn`,
                tone: "brand",
              },
            ]}
          />
        </div>
      </div>

      {/* TailAdmin Recent Orders Table Card */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        {/* Card Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 pt-5 pb-4 sm:px-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-800">Danh sách đơn đặt phòng</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Hiển thị <strong>{filteredBookings.length}</strong> / {dashboardData.bookings.length} đơn đặt phòng
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-100 transition cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            )}
            <button
              type="button"
              onClick={fetchDashboardData}
              className="rounded-[10px] border border-gray-300 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 shadow-[0_1px_2px_rgba(16,24,40,0.05)] hover:bg-gray-50 transition cursor-pointer"
            >
              Làm mới
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#465FFF] hover:bg-[#3641F5] px-3.5 py-2 text-xs font-medium text-white shadow-[0_1px_2px_rgba(16,24,40,0.08)] transition cursor-pointer"
            >
              <span>Xuất báo cáo CSV</span>
            </button>
          </div>
        </div>

        {/* Inline TailAdmin Filter Row */}
        <div className="border-t border-gray-100 bg-gray-50/60 px-5 py-3.5 sm:px-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              value={filterBookingCode}
              onChange={(e) => setFilterBookingCode(e.target.value)}
              placeholder="Lọc mã đơn (VD: bk113579)..."
              className="w-full rounded-[10px] border border-gray-200 bg-white px-3 py-2 text-xs text-gray-800 placeholder:text-gray-400 outline-none focus:border-[#465FFF] focus:ring-2 focus:ring-[#465FFF]/15"
            />
            <input
              type="text"
              value={filterUsername}
              onChange={(e) => setFilterUsername(e.target.value)}
              placeholder="Lọc tên khách hàng..."
              className="w-full rounded-[10px] border border-gray-200 bg-white px-3 py-2 text-xs text-gray-800 placeholder:text-gray-400 outline-none focus:border-[#465FFF] focus:ring-2 focus:ring-[#465FFF]/15"
            />
            <input
              type="text"
              value={filterPhone}
              onChange={(e) => setFilterPhone(e.target.value)}
              placeholder="Lọc số điện thoại..."
              className="w-full rounded-[10px] border border-gray-200 bg-white px-3 py-2 text-xs text-gray-800 placeholder:text-gray-400 outline-none focus:border-[#465FFF] focus:ring-2 focus:ring-[#465FFF]/15"
            />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full rounded-[10px] border border-gray-200 bg-white px-3 py-2 text-xs text-gray-800 outline-none focus:border-[#465FFF] focus:ring-2 focus:ring-[#465FFF]/15"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="pending">Đang chờ duyệt</option>
              <option value="confirmed">Đã duyệt</option>
              <option value="cancelled">Đã hủy</option>
            </select>
          </div>
        </div>

        {/* TailAdmin Crisp Table */}
        <div className="overflow-x-auto px-5 sm:px-6 pb-4">
          <table className="min-w-full text-sm">
            <thead className="border-y border-gray-100">
              <tr>
                <th className="py-3 pr-3 text-left text-xs font-medium text-gray-500">Mã đơn</th>
                <th className="py-3 px-3 text-left text-xs font-medium text-gray-500">Khách hàng</th>
                <th className="py-3 px-3 text-left text-xs font-medium text-gray-500">Loại phòng</th>
                <th className="py-3 px-3 text-left text-xs font-medium text-gray-500">Lịch lưu trú</th>
                <th className="py-3 px-3 text-right text-xs font-medium text-gray-500">Tổng tiền</th>
                <th className="py-3 px-3 text-center text-xs font-medium text-gray-500">Trạng thái</th>
                <th className="py-3 px-3 text-center text-xs font-medium text-gray-500">Email</th>
                <th className="py-3 pl-3 text-right text-xs font-medium text-gray-500">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-10 text-center text-sm text-gray-400">
                    Đang tải dữ liệu đơn đặt phòng...
                  </td>
                </tr>
              ) : filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-10 text-center text-sm text-gray-400">
                    {hasActiveFilter
                      ? "Không tìm thấy đơn đặt phòng nào khớp với bộ lọc."
                      : "Chưa có đơn đặt phòng nào."}
                  </td>
                </tr>
              ) : (
                paginatedBookings.map((item) => {
                  const pastCheckOut = isBookingPastCheckOut(item.checkOutDate);
                  return (
                  <tr key={item.id || item._id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="py-3.5 pr-3">
                      <span className="inline-block rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-800">
                        #{item.bookingCode || item.id || item._id}
                      </span>
                    </td>

                    <td className="py-3.5 px-3">
                      <p className="text-sm font-medium text-gray-800">
                        {item.user?.username || "Khách hàng"}
                      </p>
                      <p className="text-xs text-[#465FFF]">
                        {item.user?.phone || "Chưa có SĐT"}
                      </p>
                      <p className="text-[11px] text-gray-400">{item.user?.email}</p>
                    </td>

                    <td className="py-3.5 px-3 text-sm text-gray-600">
                      {item.room?.roomType || "Phòng tiêu chuẩn"}
                    </td>

                    <td className="py-3.5 px-3 text-xs text-gray-500 whitespace-nowrap">
                      <div>
                        Nhận: <span className="font-medium text-gray-800">{new Date(item.checkInDate).toLocaleDateString("vi-VN")}</span>
                      </div>
                      <div>
                        Trả: <span className="font-medium text-gray-800">{new Date(item.checkOutDate).toLocaleDateString("vi-VN")}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-3 text-right whitespace-nowrap">
                      <p className="text-sm font-semibold text-gray-800">
                        {Number(item.totalPrice).toLocaleString("vi-VN")} {currency}
                      </p>
                      <span
                        className={`mt-1 inline-block rounded-lg px-2 py-0.5 text-[11px] font-medium ${
                          item.status === "cancelled" && item.isPaid
                            ? item.refundStatus === "refunded"
                              ? "bg-[#ECF3FF] text-[#465FFF]"
                              : "bg-amber-50 text-amber-600"
                            : item.isPaid
                            ? "bg-green-50 text-green-600"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {item.status === "cancelled" && item.isPaid
                          ? item.refundStatus === "refunded"
                            ? "Đã hoàn tiền VNPay"
                            : "Chờ hoàn tiền VNPay"
                          : item.isPaid
                          ? "Đã thanh toán VNPay"
                          : item.paymentMethod === "VNPay"
                          ? "VNPay • Chưa trả"
                          : "Tại chỗ nghỉ"}
                      </span>
                    </td>

                    <td className="py-3.5 px-3 text-center">
                      <span
                        className={`inline-flex items-center justify-center rounded-lg px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${
                          item.status === "confirmed"
                            ? "bg-green-50 text-green-600"
                            : item.status === "cancelled"
                            ? "bg-red-50 text-red-600"
                            : "bg-amber-50 text-amber-600"
                        }`}
                      >
                        {item.status === "confirmed"
                          ? "Đã duyệt"
                          : item.status === "cancelled"
                          ? "Đã hủy"
                          : "Chờ duyệt"}
                      </span>
                    </td>

                    <td className="py-3.5 px-3 text-center">
                      <div className="flex flex-col items-center gap-1">
                        <span
                          className={`inline-block rounded-lg px-2 py-0.5 text-[11px] font-medium ${
                            item.isSendMail
                              ? "bg-[#ECF3FF] text-[#465FFF]"
                              : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {item.isSendMail ? "Đã gửi" : "Chưa gửi"}
                        </span>
                        {item.status !== "cancelled" && !(item.status === "pending" && pastCheckOut) && (
                          <button
                            type="button"
                            onClick={() => handleSendMail(item.id || item._id)}
                            disabled={isLoading}
                            className="text-[11px] text-[#465FFF] hover:underline disabled:opacity-50 font-medium cursor-pointer"
                          >
                            {isLoading && actionBookingId === (item.id || item._id)
                              ? "Đang gửi..."
                              : item.isSendMail
                              ? "Gửi lại"
                              : "Gửi mail"}
                          </button>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 pl-3 text-right whitespace-nowrap">
                      {item.status === "pending" ? (
                        pastCheckOut ? (
                          <span
                            className="inline-flex items-center rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-500"
                            title="Đơn đã đến hoặc quá ngày trả phòng, không thể duyệt"
                          >
                            Đã quá hạn
                          </span>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(item.id || item._id, "confirmed")}
                              disabled={isLoading}
                              className="rounded-lg bg-[#465FFF] hover:bg-[#3641F5] disabled:opacity-50 px-3 py-1.5 text-xs font-medium text-white transition cursor-pointer"
                            >
                              {isLoading && actionBookingId === (item.id || item._id) ? "..." : "Duyệt"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(item.id || item._id, "cancelled")}
                              disabled={isLoading}
                              className="rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 disabled:opacity-50 px-2.5 py-1.5 text-xs font-medium text-red-600 transition cursor-pointer"
                            >
                              Từ chối
                            </button>
                          </div>
                        )
                      ) : item.status === "confirmed" ? (
                        pastCheckOut ? (
                          <span
                            className="inline-flex items-center rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700"
                            title="Đơn đã đến hoặc qua ngày trả phòng, không thể hủy"
                          >
                            Đã hoàn tất
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(item.id || item._id, "cancelled")}
                            disabled={isLoading}
                            className="rounded-lg border border-gray-300 bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-600 disabled:opacity-50 px-3 py-1.5 text-xs font-medium text-gray-700 transition cursor-pointer"
                          >
                            {isLoading && actionBookingId === (item.id || item._id) ? "..." : "Hủy đơn"}
                          </button>
                        )
                      ) : item.isPaid && item.refundStatus === "pending" ? (
                        <button
                          type="button"
                          onClick={() => handleMarkRefunded(item.id || item._id)}
                          disabled={isLoading}
                          className="rounded-lg bg-amber-500 hover:bg-amber-600 disabled:opacity-50 px-3 py-1.5 text-xs font-medium text-white transition cursor-pointer"
                        >
                          {isLoading && actionBookingId === (item.id || item._id)
                            ? "..."
                            : "Xác nhận hoàn tiền"}
                        </button>
                      ) : (
                        <span className="text-xs text-gray-400">Đã đóng</span>
                      )}
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {!loading && filteredBookings.length > 0 && (
            <div className="pt-4">
              <Pagination
                currentPage={currentPage}
                totalItems={filteredBookings.length}
                pageSize={PAGE_SIZE}
                onPageChange={setCurrentPage}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
