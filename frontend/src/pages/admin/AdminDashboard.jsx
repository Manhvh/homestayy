import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import RevenueChart from '../../components/RevenueChart';
import { TailAdminKpiCard, TailAdminTargetGauge } from '../../components/dashboard/TailAdminWidgets';
import { useAppContext } from '../../context/AppContext';
import { downloadCsv } from '../../utils/csvExport';
import toast from 'react-hot-toast';

const formatCompactMoney = (val) => {
    const n = Number(val) || 0;
    if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)} tỷ`;
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)} tr`;
    return n.toLocaleString('vi-VN');
};

const AdminDashboard = () => {
    const { axios, getToken, currency } = useAppContext();
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchStats = useCallback(async () => {
        try {
            setLoading(true);
            const token = await getToken();
            const { data } = await axios.get('/api/admin/stats', {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (data.success) {
                setStats(data.stats);
            }
        } catch (error) {
            console.error("Fetch admin stats error:", error);
        } finally {
            setLoading(false);
        }
    }, [axios, getToken]);

    useEffect(() => {
        fetchStats();
    }, [fetchStats]);

    const commissionPct = Math.round((stats?.commissionRate ?? 0.08) * 100);

    const handleExportCsv = () => {
        if (!stats) return;
        const todayStr = new Date().toISOString().split('T')[0];

        const headers = [
            'Tháng',
            'Tổng số đơn',
            'Đơn đã xác nhận',
            'Đơn đã hủy',
            `Doanh thu đã xác nhận (${currency})`,
            `Doanh thu đã thanh toán VNPay (${currency})`,
            `Hoa hồng sàn ${commissionPct}% (${currency})`,
            `Trả chủ homestay (${currency})`,
        ];

        const monthlyRows = (stats.monthlyRevenue || []).map((m) => [
            m.month,
            m.totalBookings || 0,
            m.confirmedBookings || 0,
            m.cancelledBookings || 0,
            Number(m.revenue) || 0,
            Number(m.paidRevenue) || 0,
            Number(m.commission) || 0,
            Number(m.ownerRevenue) || 0,
        ]);

        const summaryRows = [
            [],
            ['TỔNG QUAN TOÀN HỆ THỐNG'],
            ['Tổng người dùng', stats.totalUsers || 0],
            ['Tổng Chủ homestay', stats.totalOwners || 0],
            ['Tổng Homestay', stats.totalHotels || 0],
            ['Homestay đã duyệt', stats.approvedHotels || 0],
            ['Homestay chờ duyệt', stats.pendingHotels || 0],
            ['Tổng lượt đặt phòng', stats.totalBookings || 0],
            ['Tổng đơn đã xác nhận', stats.confirmedBookings || 0],
            [`Tổng doanh thu đã duyệt (${currency})`, Number(stats.totalRevenue) || 0],
            [`Tổng doanh thu VNPay (${currency})`, Number(stats.onlineRevenue) || 0],
            [`Tổng hoa hồng sàn ${commissionPct}% (${currency})`, Number(stats.platformCommission) || 0],
            [`Tổng tiền trả chủ homestay (${currency})`, Number(stats.ownerPayout) || 0],
            ['Tổng đánh giá', stats.totalReviews || 0],
            ['Điểm đánh giá trung bình', stats.averageRating || 0],
        ];

        downloadCsv({
            filename: `bao-cao-thong-ke-admin-${todayStr}.csv`,
            headers,
            rows: [...monthlyRows, ...summaryRows],
        });
        toast.success('Đã xuất báo cáo thống kê CSV thành công!');
    };

    if (loading) {
        return (
            <div className="grid grid-cols-12 gap-4 md:gap-6 animate-pulse">
                <div className="col-span-12 xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="h-36 rounded-2xl border border-gray-200 bg-white p-6" />
                    ))}
                </div>
                <div className="col-span-12 xl:col-span-5 h-80 rounded-2xl border border-gray-200 bg-white" />
            </div>
        );
    }

    const totalBookings = Number(stats?.totalBookings) || 0;
    const confirmedBookings = Number(stats?.confirmedBookings) || 0;
    const confirmRate = totalBookings > 0 ? (confirmedBookings / totalBookings) * 100 : 0;
    const totalHotels = Number(stats?.totalHotels) || 0;
    const approvedHotels = Number(stats?.approvedHotels) || 0;
    const pendingHotels = Number(stats?.pendingHotels) || 0;

    return (
        <div className="space-y-6">
            {/* TailAdmin 12-Column Top Grid */}
            <div className="grid grid-cols-12 gap-4 md:gap-6">
                {/* Left 7 Columns: 2x2 KPI Cards + Monthly Revenue Chart */}
                <div className="col-span-12 space-y-6 xl:col-span-7">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6">
                        <TailAdminKpiCard
                            label="Tổng người dùng"
                            value={(stats?.totalUsers || 0).toLocaleString('vi-VN')}
                            subtext={`Bao gồm ${stats?.totalOwners || 0} chủ homestay`}
                            badgeText="Hoạt động"
                            badgeTone="brand"
                            icon={
                                <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                            }
                        />

                        <TailAdminKpiCard
                            label="Homestay & Chỗ nghỉ"
                            value={totalHotels}
                            subtext={`${approvedHotels} đã duyệt công khai`}
                            badgeText={pendingHotels > 0 ? `${pendingHotels} chờ duyệt` : "Đã duyệt hết"}
                            badgeTone={pendingHotels > 0 ? "warning" : "success"}
                            icon={
                                <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                </svg>
                            }
                        />

                        <TailAdminKpiCard
                            label={`Hoa hồng sàn (${commissionPct}%)`}
                            value={`${formatCompactMoney(stats?.platformCommission)} ${currency}`}
                            subtext={`Doanh thu: ${formatCompactMoney(stats?.totalRevenue)} · Trả chủ nhà: ${formatCompactMoney(stats?.ownerPayout)} ${currency}`}
                            badgeText={`${confirmedBookings}/${totalBookings} đơn`}
                            badgeTone="success"
                            icon={
                                <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            }
                        />

                        <TailAdminKpiCard
                            label="Đánh giá trung bình"
                            value={`${stats?.averageRating || 0} / 5.0`}
                            subtext={`${stats?.totalReviews || 0} phản hồi khách hàng`}
                            badgeText="★ Xác thực"
                            badgeTone="warning"
                            icon={
                                <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                                </svg>
                            }
                        />
                    </div>

                    {/* TailAdmin Monthly Sales Bar Chart */}
                    <RevenueChart
                        data={stats?.monthlyRevenue || []}
                        currency={currency}
                        title="Doanh thu toàn sàn (6 tháng gần nhất)"
                        subtitle="Tổng hợp doanh thu đơn đã xác nhận trên hệ thống ManhVHomestay"
                        onExportCsv={handleExportCsv}
                        exportLabel="Xuất CSV"
                    />
                </div>

                {/* Right 5 Columns: TailAdmin 2-Tone Performance Target Gauge */}
                <div className="col-span-12 xl:col-span-5">
                    <TailAdminTargetGauge
                        title="Hiệu suất vận hành sàn"
                        subtitle="Tỷ lệ đơn đặt phòng được xác nhận thành công toàn hệ thống"
                        percentage={confirmRate}
                        badgeText={`${confirmedBookings} / ${totalBookings} đơn`}
                        caption={`Hệ thống đang vận hành ${approvedHotels}/${totalHotels} homestay đạt kiểm duyệt với tổng doanh thu xác nhận ${Number(stats?.totalRevenue || 0).toLocaleString('vi-VN')} ${currency}. Hoa hồng sàn thu được: ${Number(stats?.platformCommission || 0).toLocaleString('vi-VN')} ${currency}.`}
                        metrics={[
                            {
                                label: "Doanh thu",
                                value: `${formatCompactMoney(stats?.totalRevenue)} đ`,
                                tone: "default",
                            },
                            {
                                label: "VNPay",
                                value: `${formatCompactMoney(stats?.onlineRevenue)} đ`,
                                tone: "success",
                            },
                            {
                                label: "Homestay duyệt",
                                value: `${approvedHotels}/${totalHotels}`,
                                tone: "brand",
                            },
                        ]}
                    />
                </div>
            </div>

            {/* TailAdmin Bottom Row: Recent Orders Table (7 cols) + Recent Reviews (5 cols) */}
            <div className="grid grid-cols-12 gap-4 md:gap-6">
                {/* Recent Bookings — Exact TailAdmin Table Card */}
                <div className="col-span-12 xl:col-span-7 overflow-hidden rounded-2xl border border-gray-200 bg-white px-4 pt-5 pb-3 sm:px-6">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h3 className="text-lg font-semibold text-gray-800">Đơn đặt phòng mới nhất</h3>
                            <p className="text-xs text-gray-500 mt-0.5">Giao dịch phát sinh gần đây trên toàn sàn</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handleExportCsv}
                                className="inline-flex items-center gap-1.5 rounded-[10px] border border-gray-300 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 shadow-[0_1px_2px_rgba(16,24,40,0.05)] hover:bg-gray-50 transition cursor-pointer"
                            >
                                Xuất CSV
                            </button>
                            <Link
                                to="/admin/revenue"
                                className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#465FFF]/30 bg-[#ECF3FF] px-3.5 py-2 text-xs font-medium text-[#465FFF] shadow-[0_1px_2px_rgba(16,24,40,0.05)] hover:bg-[#DDE7FF] transition"
                            >
                                Doanh thu Homestay
                            </Link>
                            <Link
                                to="/admin/hotels"
                                className="inline-flex items-center gap-1.5 rounded-[10px] border border-gray-300 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 shadow-[0_1px_2px_rgba(16,24,40,0.05)] hover:bg-gray-50 transition"
                            >
                                Duyệt Homestay
                            </Link>
                        </div>
                    </div>

                    {stats?.recentBookings && stats.recentBookings.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="min-w-full">
                                <thead className="border-y border-gray-100">
                                    <tr>
                                        <th className="py-3 text-left text-xs font-medium text-gray-500">Khách hàng & Homestay</th>
                                        <th className="py-3 text-left text-xs font-medium text-gray-500">Thanh toán</th>
                                        <th className="py-3 text-right text-xs font-medium text-gray-500">Tổng tiền</th>
                                        <th className="py-3 text-right text-xs font-medium text-gray-500">Trạng thái</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {stats.recentBookings.slice(0, 6).map((b) => (
                                        <tr key={b.id || b._id} className="hover:bg-gray-50/60 transition-colors">
                                            <td className="py-3 pr-3">
                                                <p className="text-sm font-medium text-gray-800 truncate max-w-[230px]">
                                                    {b.hotel?.name || "Homestay"}
                                                </p>
                                                <p className="text-xs text-gray-500">
                                                    {b.user?.username || "Khách"} · {new Date(b.createdAt).toLocaleDateString('vi-VN')}
                                                </p>
                                            </td>
                                            <td className="py-3 pr-3">
                                                <span className={`inline-flex rounded-lg px-2 py-0.5 text-xs font-medium ${
                                                    b.isPaid ? "bg-green-50 text-green-600" : "bg-gray-100 text-gray-600"
                                                }`}>
                                                    {b.isPaid ? "VNPay • Đã trả" : b.paymentMethod === "VNPay" ? "VNPay" : "Tại chỗ"}
                                                </span>
                                            </td>
                                            <td className="py-3 text-right text-sm font-semibold text-gray-800 whitespace-nowrap">
                                                {Number(b.totalPrice).toLocaleString('vi-VN')} {currency}
                                            </td>
                                            <td className="py-3 pl-3 text-right">
                                                <span className={`inline-flex items-center justify-center rounded-lg px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${
                                                    b.status === "confirmed"
                                                        ? "bg-green-50 text-green-600"
                                                        : b.status === "cancelled"
                                                        ? "bg-red-50 text-red-600"
                                                        : "bg-amber-50 text-amber-600"
                                                }`}>
                                                    {b.status === "confirmed" ? "Đã duyệt" : b.status === "cancelled" ? "Đã hủy" : "Chờ duyệt"}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="py-8 text-center text-sm text-gray-400">Chưa có đơn đặt phòng nào.</p>
                    )}
                </div>

                {/* Recent Reviews Card */}
                <div className="col-span-12 xl:col-span-5 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
                    <div className="mb-4 flex items-center justify-between gap-2">
                        <div>
                            <h3 className="text-lg font-semibold text-gray-800">Đánh giá mới nhất</h3>
                            <p className="text-xs text-gray-500 mt-0.5">Phản hồi từ khách đã lưu trú</p>
                        </div>
                        <Link
                            to="/admin/reviews"
                            className="inline-flex items-center rounded-[10px] border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 shadow-[0_1px_2px_rgba(16,24,40,0.05)] hover:bg-gray-50 transition"
                        >
                            Xem tất cả
                        </Link>
                    </div>

                    {stats?.recentReviews && stats.recentReviews.length > 0 ? (
                        <div className="divide-y divide-gray-100">
                            {stats.recentReviews.slice(0, 5).map((r) => (
                                <div key={r.id || r._id} className="py-3 first:pt-1 last:pb-0">
                                    <div className="flex items-center justify-between gap-2">
                                        <p className="text-sm font-medium text-gray-800 truncate">
                                            {r.user?.username || "Ẩn danh"}
                                            <span className="text-gray-400 font-normal"> · {r.hotel?.name}</span>
                                        </p>
                                        <span className="shrink-0 inline-flex items-center rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-600">
                                            ★ {r.rating}
                                        </span>
                                    </div>
                                    <p className="text-xs text-gray-500 line-clamp-2 mt-1 leading-relaxed">
                                        "{r.comment}"
                                    </p>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="py-8 text-center text-sm text-gray-400">Chưa có đánh giá nào.</p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;
