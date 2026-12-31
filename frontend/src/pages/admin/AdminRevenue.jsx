import React, { useEffect, useState, useMemo, useCallback } from 'react';
import Title from '../../components/Title';
import Pagination from '../../components/Pagination';
import RevenueChart from '../../components/RevenueChart';
import { useAppContext } from '../../context/AppContext';
import { downloadCsv } from '../../utils/csvExport';
import { assets } from '../../assets/assets';
import toast from 'react-hot-toast';

const PAGE_SIZE = 10;

const getCurrentYearMonth = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const formatMonthLabel = (ym) => {
    const match = String(ym || '').match(/^(\d{4})-(\d{2})$/);
    if (!match) return ym || '';
    return `Tháng ${match[2]}/${match[1]}`;
};

const formatCompactMoney = (val) => {
    const n = Number(val) || 0;
    if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)} tỷ`;
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)} tr`;
    return n.toLocaleString('vi-VN');
};

const getStatusBadge = (status) => {
    if (status === 'approved') {
        return {
            label: 'Đã duyệt',
            className: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
            dotClass: 'bg-emerald-500',
        };
    }
    if (status === 'rejected') {
        return {
            label: 'Từ chối',
            className: 'bg-rose-50 text-rose-700 border border-rose-200',
            dotClass: 'bg-rose-500',
        };
    }
    return {
        label: 'Chờ duyệt',
        className: 'bg-amber-50 text-amber-700 border border-amber-200',
        dotClass: 'bg-amber-500',
    };
};

const EMPTY_BUCKET = {
    totalBookings: 0,
    confirmedBookings: 0,
    pendingBookings: 0,
    cancelledBookings: 0,
    grossRevenue: 0,
    onlineRevenue: 0,
    payAtHotelRevenue: 0,
    platformCommission: 0,
    ownerPayout: 0,
};

const sumBuckets = (list, pick) =>
    list.reduce(
        (acc, h) => {
            const m = pick(h) || EMPTY_BUCKET;
            acc.totalBookings += Number(m.totalBookings) || 0;
            acc.confirmedBookings += Number(m.confirmedBookings) || 0;
            acc.grossRevenue += Number(m.grossRevenue) || 0;
            acc.onlineRevenue += Number(m.onlineRevenue) || 0;
            acc.payAtHotelRevenue += Number(m.payAtHotelRevenue) || 0;
            acc.platformCommission += Number(m.platformCommission) || 0;
            acc.ownerPayout += Number(m.ownerPayout) || 0;
            if ((Number(m.grossRevenue) || 0) > 0) acc.hotelsWithRevenue += 1;
            return acc;
        },
        {
            totalBookings: 0,
            confirmedBookings: 0,
            grossRevenue: 0,
            onlineRevenue: 0,
            payAtHotelRevenue: 0,
            platformCommission: 0,
            ownerPayout: 0,
            hotelsWithRevenue: 0,
        }
    );

const AdminRevenue = () => {
    const { axios, getToken, currency } = useAppContext();
    const currentYearMonth = useMemo(() => getCurrentYearMonth(), []);

    const [hotels, setHotels] = useState([]);
    const [commissionRate, setCommissionRate] = useState(0.08);
    const [loading, setLoading] = useState(true);

    const [selectedMonth, setSelectedMonth] = useState(currentYearMonth);
    const [viewMode, setViewMode] = useState('monthly'); // 'monthly' | 'allTime'
    const [searchKeyword, setSearchKeyword] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');
    const [sortBy, setSortBy] = useState('revenue_desc');
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedHotel, setSelectedHotel] = useState(null);

    const commissionPct = Math.round((commissionRate ?? 0.08) * 100);
    const ownerPct = 100 - commissionPct;
    const monthLabel = formatMonthLabel(selectedMonth);

    const fetchRevenue = useCallback(async () => {
        try {
            setLoading(true);
            const token = await getToken();
            const { data } = await axios.get('/api/admin/revenue', {
                headers: { Authorization: `Bearer ${token}` },
                params: { month: selectedMonth },
            });
            if (data.success) {
                setHotels(data.hotels || []);
                setCommissionRate(data.summary?.commissionRate ?? 0.08);
            } else {
                toast.error(data.message || 'Không thể tải dữ liệu doanh thu.');
            }
        } catch (error) {
            console.error('Fetch admin revenue error:', error);
            toast.error(error.response?.data?.message || 'Không thể tải dữ liệu doanh thu theo homestay.');
        } finally {
            setLoading(false);
        }
    }, [axios, getToken, selectedMonth]);

    useEffect(() => {
        fetchRevenue();
    }, [fetchRevenue]);

    const filteredHotels = useMemo(() => {
        const kw = searchKeyword.trim().toLowerCase();
        const list = hotels.filter((h) => {
            if (filterStatus !== 'all' && h.status !== filterStatus) return false;
            if (!kw) return true;
            const fields = [
                h.name,
                h.city,
                h.address,
                h.contact,
                h.owner?.username,
                h.owner?.email,
            ];
            return fields.some((f) => String(f || '').toLowerCase().includes(kw));
        });

        const getM = (h) => (viewMode === 'monthly' ? h.monthly : h.allTime) || h;
        const sorted = [...list];
        if (sortBy === 'revenue_asc') {
            sorted.sort((a, b) => (getM(a).grossRevenue || 0) - (getM(b).grossRevenue || 0));
        } else if (sortBy === 'bookings_desc') {
            sorted.sort((a, b) => (getM(b).confirmedBookings || 0) - (getM(a).confirmedBookings || 0));
        } else if (sortBy === 'newest') {
            sorted.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        } else {
            sorted.sort(
                (a, b) =>
                    (getM(b).grossRevenue || 0) - (getM(a).grossRevenue || 0) ||
                    (b.allTime?.grossRevenue || 0) - (a.allTime?.grossRevenue || 0)
            );
        }
        return sorted;
    }, [hotels, searchKeyword, filterStatus, sortBy, viewMode]);

    const filteredTotals = useMemo(
        () => ({
            monthly: sumBuckets(filteredHotels, (h) => h.monthly),
            allTime: sumBuckets(filteredHotels, (h) => h.allTime || h),
        }),
        [filteredHotels]
    );

    useEffect(() => {
        setCurrentPage(1);
    }, [searchKeyword, filterStatus, sortBy, selectedMonth, viewMode]);

    const paginatedHotels = useMemo(() => {
        const startIndex = (currentPage - 1) * PAGE_SIZE;
        return filteredHotels.slice(startIndex, startIndex + PAGE_SIZE);
    }, [filteredHotels, currentPage]);

    const hasActiveFilters =
        selectedMonth !== currentYearMonth ||
        searchKeyword.trim() !== '' ||
        filterStatus !== 'all' ||
        sortBy !== 'revenue_desc';

    const handleResetFilters = () => {
        setSelectedMonth(currentYearMonth);
        setSearchKeyword('');
        setFilterStatus('all');
        setSortBy('revenue_desc');
    };

    const handleExportCsv = () => {
        const todayStr = new Date().toISOString().split('T')[0];
        const headers = [
            'Homestay',
            'Khu vực',
            'Trạng thái',
            'Chủ homestay',
            'Email chủ nhà',
            'Số phòng',
            `Đơn xác nhận (${monthLabel})`,
            `Doanh thu ${monthLabel} (${currency})`,
            `Hoa hồng Admin ${commissionPct}% - ${monthLabel} (${currency})`,
            `Chủ nhà nhận ${ownerPct}% - ${monthLabel} (${currency})`,
            'Tổng đơn xác nhận (Từ trước tới nay)',
            `Tổng doanh thu từ trước tới nay (${currency})`,
            `Tổng hoa hồng Admin ${commissionPct}% (${currency})`,
            `Tổng chủ nhà nhận ${ownerPct}% (${currency})`,
            `Tổng VNPay (${currency})`,
            `Tổng tại chỗ (${currency})`,
        ];

        const rows = filteredHotels.map((h) => {
            const m = h.monthly || EMPTY_BUCKET;
            const a = h.allTime || h;
            return [
                h.name || '',
                h.city || '',
                getStatusBadge(h.status).label,
                h.owner?.username || '',
                h.owner?.email || '',
                Number(h.roomCount) || 0,
                Number(m.confirmedBookings) || 0,
                Number(m.grossRevenue) || 0,
                Number(m.platformCommission) || 0,
                Number(m.ownerPayout) || 0,
                Number(a.confirmedBookings) || 0,
                Number(a.grossRevenue) || 0,
                Number(a.platformCommission) || 0,
                Number(a.ownerPayout) || 0,
                Number(a.onlineRevenue) || 0,
                Number(a.payAtHotelRevenue) || 0,
            ];
        });

        rows.push([
            'TỔNG CỘNG',
            `${filteredHotels.length} homestay`,
            '',
            '',
            '',
            filteredHotels.reduce((s, h) => s + (Number(h.roomCount) || 0), 0),
            filteredTotals.monthly.confirmedBookings,
            filteredTotals.monthly.grossRevenue,
            filteredTotals.monthly.platformCommission,
            filteredTotals.monthly.ownerPayout,
            filteredTotals.allTime.confirmedBookings,
            filteredTotals.allTime.grossRevenue,
            filteredTotals.allTime.platformCommission,
            filteredTotals.allTime.ownerPayout,
            filteredTotals.allTime.onlineRevenue,
            filteredTotals.allTime.payAtHotelRevenue,
        ]);

        downloadCsv({
            filename: `doanh-thu-homestay-${selectedMonth}-${todayStr}.csv`,
            headers,
            rows,
        });
        toast.success('Đã xuất báo cáo doanh thu theo tháng & lũy kế (CSV)!');
    };

    const activeTotals = viewMode === 'monthly' ? filteredTotals.monthly : filteredTotals.allTime;
    const otherTotals = viewMode === 'monthly' ? filteredTotals.allTime : filteredTotals.monthly;

    return (
        <div className="w-full space-y-6 pb-8">
            <Title
                align="left"
                font="outfit"
                title="Quản Lý Doanh Thu Theo Homestay"
                subTitle={`Theo dõi doanh thu theo tháng và tổng doanh thu lũy kế từ trước tới nay, kèm hoa hồng Admin (${commissionPct}%) và tiền thực nhận của Chủ homestay (${ownerPct}%).`}
            />

            {/* Two Side-by-Side Overview Panels: Monthly Revenue vs All-Time Cumulative Revenue */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
                {/* Panel 1: Monthly Revenue */}
                <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <span className="inline-flex items-center rounded-full bg-[#ECF3FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#465FFF]">
                                Theo tháng
                            </span>
                            <h3 className="text-base font-bold text-gray-900 mt-1">
                                Doanh thu {monthLabel}
                            </h3>
                        </div>
                        <div className="flex items-center gap-2">
                            <input
                                type="month"
                                value={selectedMonth}
                                onChange={(e) => setSelectedMonth(e.target.value || currentYearMonth)}
                                aria-label="Chọn tháng thống kê"
                                className="px-2.5 py-1.5 text-xs font-medium border border-gray-300 rounded-xl bg-white outline-none focus:ring-2 focus:ring-[#465FFF]/30 focus:border-[#465FFF]"
                            />
                            {selectedMonth !== currentYearMonth && (
                                <button
                                    type="button"
                                    onClick={() => setSelectedMonth(currentYearMonth)}
                                    className="px-2.5 py-1.5 text-xs font-semibold text-[#465FFF] bg-[#ECF3FF] hover:bg-[#DDE7FF] rounded-xl transition cursor-pointer"
                                >
                                    Tháng này
                                </button>
                            )}
                        </div>
                    </div>

                    <div>
                        <p className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
                            {filteredTotals.monthly.grossRevenue.toLocaleString('vi-VN')} {currency}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                            {filteredTotals.monthly.confirmedBookings}/{filteredTotals.monthly.totalBookings} đơn xác nhận ·{' '}
                            {filteredTotals.monthly.hotelsWithRevenue}/{filteredHotels.length} homestay có doanh thu
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-gray-100">
                        <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 px-3.5 py-2.5">
                            <p className="text-[11px] font-medium text-emerald-700">Hoa hồng Admin ({commissionPct}%)</p>
                            <p className="text-sm font-bold text-emerald-700 mt-0.5">
                                +{formatCompactMoney(filteredTotals.monthly.platformCommission)} {currency}
                            </p>
                        </div>
                        <div className="rounded-xl bg-[#ECF3FF]/70 border border-blue-100 px-3.5 py-2.5">
                            <p className="text-[11px] font-medium text-[#465FFF]">Trả Chủ nhà ({ownerPct}%)</p>
                            <p className="text-sm font-bold text-[#465FFF] mt-0.5">
                                {formatCompactMoney(filteredTotals.monthly.ownerPayout)} {currency}
                            </p>
                        </div>
                        <div className="rounded-xl bg-gray-50 border border-gray-100 px-3.5 py-2.5">
                            <p className="text-[11px] font-medium text-gray-500">Qua VNPay</p>
                            <p className="text-sm font-bold text-gray-800 mt-0.5">
                                {formatCompactMoney(filteredTotals.monthly.onlineRevenue)} {currency}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Panel 2: All-Time Cumulative Revenue */}
                <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                                Lũy kế toàn thời gian
                            </span>
                            <h3 className="text-base font-bold text-gray-900 mt-1">
                                Tổng doanh thu từ trước tới nay
                            </h3>
                        </div>
                        <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-3 py-1.5 rounded-xl">
                            {filteredHotels.length} homestay đã đăng ký
                        </span>
                    </div>

                    <div>
                        <p className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
                            {filteredTotals.allTime.grossRevenue.toLocaleString('vi-VN')} {currency}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                            {filteredTotals.allTime.confirmedBookings}/{filteredTotals.allTime.totalBookings} đơn xác nhận lũy kế ·{' '}
                            {filteredTotals.allTime.hotelsWithRevenue}/{filteredHotels.length} homestay có doanh thu
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-gray-100">
                        <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 px-3.5 py-2.5">
                            <p className="text-[11px] font-medium text-emerald-700">Tổng hoa hồng Admin ({commissionPct}%)</p>
                            <p className="text-sm font-bold text-emerald-700 mt-0.5">
                                +{formatCompactMoney(filteredTotals.allTime.platformCommission)} {currency}
                            </p>
                        </div>
                        <div className="rounded-xl bg-[#ECF3FF]/70 border border-blue-100 px-3.5 py-2.5">
                            <p className="text-[11px] font-medium text-[#465FFF]">Tổng trả Chủ nhà ({ownerPct}%)</p>
                            <p className="text-sm font-bold text-[#465FFF] mt-0.5">
                                {formatCompactMoney(filteredTotals.allTime.ownerPayout)} {currency}
                            </p>
                        </div>
                        <div className="rounded-xl bg-gray-50 border border-gray-100 px-3.5 py-2.5">
                            <p className="text-[11px] font-medium text-gray-500">Tổng qua VNPay</p>
                            <p className="text-sm font-bold text-gray-800 mt-0.5">
                                {formatCompactMoney(filteredTotals.allTime.onlineRevenue)} {currency}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Table Mode Switch & Filter Toolbar */}
            <div className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs space-y-3">
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                        {/* Segmented Mode Switch */}
                        <div className="inline-flex rounded-xl bg-gray-100 p-1">
                            <button
                                type="button"
                                onClick={() => setViewMode('monthly')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                                    viewMode === 'monthly'
                                        ? 'bg-[#465FFF] text-white shadow-xs'
                                        : 'text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                Theo {monthLabel}
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('allTime')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                                    viewMode === 'allTime'
                                        ? 'bg-[#465FFF] text-white shadow-xs'
                                        : 'text-gray-600 hover:text-gray-900'
                                }`}
                            >
                                Tổng từ trước tới nay
                            </button>
                        </div>

                        <input
                            type="text"
                            value={searchKeyword}
                            onChange={(e) => setSearchKeyword(e.target.value)}
                            placeholder="Tìm tên homestay, chủ nhà, email, khu vực..."
                            className="w-full sm:w-60 px-3.5 py-2 text-xs border border-gray-300 rounded-xl outline-none focus:ring-2 focus:ring-[#465FFF]/30 focus:border-[#465FFF]"
                        />

                        <select
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                            className="px-3 py-2 text-xs font-medium border border-gray-300 rounded-xl bg-white outline-none focus:ring-2 focus:ring-[#465FFF]/30 focus:border-[#465FFF]"
                        >
                            <option value="all">Tất cả trạng thái</option>
                            <option value="approved">Đã duyệt</option>
                            <option value="pending">Chờ duyệt</option>
                            <option value="rejected">Từ chối</option>
                        </select>

                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            className="px-3 py-2 text-xs font-medium border border-gray-300 rounded-xl bg-white outline-none focus:ring-2 focus:ring-[#465FFF]/30 focus:border-[#465FFF]"
                        >
                            <option value="revenue_desc">Doanh thu cao → thấp</option>
                            <option value="revenue_asc">Doanh thu thấp → cao</option>
                            <option value="bookings_desc">Đơn xác nhận nhiều nhất</option>
                            <option value="newest">Mới đăng ký gần đây</option>
                        </select>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={handleResetFilters}
                                className="rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-100 transition cursor-pointer"
                            >
                                Đặt lại
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={fetchRevenue}
                            className="rounded-[10px] border border-gray-300 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 shadow-[0_1px_2px_rgba(16,24,40,0.05)] hover:bg-gray-50 transition cursor-pointer"
                        >
                            Làm mới
                        </button>
                        <button
                            type="button"
                            onClick={handleExportCsv}
                            disabled={filteredHotels.length === 0}
                            className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#465FFF] hover:bg-[#3641F5] disabled:opacity-50 px-3.5 py-2 text-xs font-medium text-white shadow-[0_1px_2px_rgba(16,24,40,0.08)] transition cursor-pointer"
                        >
                            <span>Xuất CSV</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Per-Homestay Revenue Table */}
            {loading ? (
                <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center text-sm text-gray-500">
                    Đang tải dữ liệu doanh thu theo từng homestay...
                </div>
            ) : filteredHotels.length === 0 ? (
                <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center text-sm text-gray-500">
                    Không có homestay nào khớp với bộ lọc hiện tại.
                </div>
            ) : (
                <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden w-full">
                    <div className="overflow-x-auto w-full">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-gray-50/80 border-b border-gray-200 text-gray-500 font-semibold text-xs uppercase tracking-wider whitespace-nowrap">
                                <tr>
                                    <th className="py-3.5 px-5 text-left">Homestay</th>
                                    <th className="py-3.5 px-4 text-left">Chủ homestay</th>
                                    <th className="py-3.5 px-4 text-center">
                                        {viewMode === 'monthly' ? `Đơn (${monthLabel})` : 'Đơn (Lũy kế)'}
                                    </th>
                                    <th className="py-3.5 px-4 text-right">
                                        {viewMode === 'monthly' ? `Doanh thu ${monthLabel}` : 'Tổng doanh thu'}
                                    </th>
                                    <th className="py-3.5 px-4 text-right">Hoa hồng Admin ({commissionPct}%)</th>
                                    <th className="py-3.5 px-4 text-right">Chủ nhà nhận ({ownerPct}%)</th>
                                    <th className="py-3.5 px-4 text-right">
                                        {viewMode === 'monthly' ? 'Tổng từ trước tới nay' : `Doanh thu ${monthLabel}`}
                                    </th>
                                    <th className="py-3.5 px-5 text-center">Chi tiết</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {paginatedHotels.map((hotel) => {
                                    const statusBadge = getStatusBadge(hotel.status);
                                    const m = (viewMode === 'monthly' ? hotel.monthly : hotel.allTime) || hotel;
                                    const other = (viewMode === 'monthly' ? hotel.allTime : hotel.monthly) || EMPTY_BUCKET;
                                    return (
                                        <tr key={hotel._id || hotel.id} className="hover:bg-gray-50/70 transition-colors">
                                            <td className="py-4 px-5 min-w-[240px]">
                                                <div className="flex items-center gap-3">
                                                    {hotel.image && (
                                                        <img
                                                            src={hotel.image}
                                                            alt={hotel.name}
                                                            className="w-14 h-11 rounded-xl object-cover border border-gray-200 shrink-0"
                                                        />
                                                    )}
                                                    <div className="min-w-0">
                                                        <p className="font-bold text-gray-900 text-sm truncate max-w-[200px]">
                                                            {hotel.name}
                                                        </p>
                                                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${statusBadge.className}`}>
                                                                <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dotClass}`} />
                                                                {statusBadge.label}
                                                            </span>
                                                            <span className="text-[11px] text-gray-500">
                                                                {hotel.city} · {hotel.roomCount || 0} phòng
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="py-4 px-4 min-w-[170px]">
                                                <div className="flex items-center gap-2.5">
                                                    <img
                                                        src={hotel.owner?.image || assets.userIcon}
                                                        alt={hotel.owner?.username || 'Chủ nhà'}
                                                        className="w-8 h-8 rounded-full object-cover border border-gray-200 shrink-0"
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="font-semibold text-gray-800 text-xs truncate max-w-[130px]">
                                                            {hotel.owner?.username || 'Chủ nhà'}
                                                        </p>
                                                        <p className="text-[11px] text-gray-400 truncate max-w-[140px]">
                                                            {hotel.owner?.email || hotel.contact}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="py-4 px-4 text-center whitespace-nowrap">
                                                <p className="font-bold text-gray-800 text-sm">
                                                    {m.confirmedBookings || 0} / {m.totalBookings || 0}
                                                </p>
                                                <p className="text-[11px] text-gray-400 mt-0.5">
                                                    {viewMode === 'monthly'
                                                        ? `Lũy kế: ${other.confirmedBookings || 0} đơn`
                                                        : `${monthLabel}: ${other.confirmedBookings || 0} đơn`}
                                                </p>
                                            </td>

                                            <td className="py-4 px-4 text-right whitespace-nowrap">
                                                <p className="font-bold text-gray-900">
                                                    {Number(m.grossRevenue || 0).toLocaleString('vi-VN')} {currency}
                                                </p>
                                                <p className="text-[11px] text-gray-400 mt-0.5">
                                                    VNPay: {Number(m.onlineRevenue || 0).toLocaleString('vi-VN')} {currency}
                                                </p>
                                            </td>

                                            <td className="py-4 px-4 text-right whitespace-nowrap">
                                                <span className="font-bold text-emerald-600">
                                                    +{Number(m.platformCommission || 0).toLocaleString('vi-VN')} {currency}
                                                </span>
                                            </td>

                                            <td className="py-4 px-4 text-right whitespace-nowrap">
                                                <span className="font-bold text-[#465FFF]">
                                                    {Number(m.ownerPayout || 0).toLocaleString('vi-VN')} {currency}
                                                </span>
                                            </td>

                                            <td className="py-4 px-4 text-right whitespace-nowrap">
                                                <p className="font-semibold text-gray-800">
                                                    {Number(other.grossRevenue || 0).toLocaleString('vi-VN')} {currency}
                                                </p>
                                                <p className="text-[11px] text-emerald-600 mt-0.5">
                                                    Admin {commissionPct}%: +{Number(other.platformCommission || 0).toLocaleString('vi-VN')}
                                                </p>
                                            </td>

                                            <td className="py-4 px-5 text-center whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedHotel(hotel)}
                                                    className="px-3 py-1.5 bg-[#ECF3FF] hover:bg-[#DDE7FF] text-[#465FFF] rounded-lg text-xs font-semibold transition cursor-pointer"
                                                >
                                                    Xem biểu đồ
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                            <tfoot className="bg-gray-50 border-t-2 border-gray-200 font-bold text-gray-900">
                                <tr>
                                    <td colSpan={2} className="py-3.5 px-5 text-xs uppercase tracking-wider text-gray-600">
                                        Tổng cộng ({filteredHotels.length} homestay)
                                    </td>
                                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                        {activeTotals.confirmedBookings} / {activeTotals.totalBookings}
                                    </td>
                                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                        {activeTotals.grossRevenue.toLocaleString('vi-VN')} {currency}
                                    </td>
                                    <td className="py-3.5 px-4 text-right text-emerald-600 whitespace-nowrap">
                                        +{activeTotals.platformCommission.toLocaleString('vi-VN')} {currency}
                                    </td>
                                    <td className="py-3.5 px-4 text-right text-[#465FFF] whitespace-nowrap">
                                        {activeTotals.ownerPayout.toLocaleString('vi-VN')} {currency}
                                    </td>
                                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                        {otherTotals.grossRevenue.toLocaleString('vi-VN')} {currency}
                                    </td>
                                    <td className="py-3.5 px-5" />
                                </tr>
                            </tfoot>
                        </table>
                    </div>

                    <div className="px-5 pb-4">
                        <Pagination
                            currentPage={currentPage}
                            totalItems={filteredHotels.length}
                            pageSize={PAGE_SIZE}
                            onPageChange={setCurrentPage}
                        />
                    </div>
                </div>
            )}

            {/* Per-Homestay Detail Modal (Monthly + All-Time + 6-Month Chart) */}
            {selectedHotel && (() => {
                const m = selectedHotel.monthly || EMPTY_BUCKET;
                const a = selectedHotel.allTime || selectedHotel;
                return (
                    <div
                        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
                        onClick={() => setSelectedHotel(null)}
                    >
                        <div
                            className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 space-y-5 relative"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <button
                                type="button"
                                onClick={() => setSelectedHotel(null)}
                                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center text-xs font-bold cursor-pointer"
                                aria-label="Đóng"
                            >
                                ✕
                            </button>

                            <div className="pr-8">
                                <p className="text-xs font-semibold text-[#465FFF] uppercase">
                                    Chi tiết doanh thu Homestay
                                </p>
                                <h3 className="text-xl font-bold text-gray-900 mt-1">{selectedHotel.name}</h3>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    {selectedHotel.address ? `${selectedHotel.address}, ` : ''}
                                    {selectedHotel.city} · Chủ nhà: <strong className="text-gray-700">{selectedHotel.owner?.username || 'Chủ nhà'}</strong>
                                    {selectedHotel.owner?.email ? ` (${selectedHotel.owner.email})` : ''} · SĐT: {selectedHotel.contact}
                                </p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="rounded-xl border border-blue-200 bg-[#ECF3FF]/40 p-4 space-y-2">
                                    <p className="text-xs font-bold text-[#465FFF] uppercase">
                                        Doanh thu {monthLabel}
                                    </p>
                                    <p className="text-lg font-bold text-gray-900">
                                        {Number(m.grossRevenue || 0).toLocaleString('vi-VN')} {currency}
                                    </p>
                                    <div className="text-xs space-y-1 text-gray-600 pt-1 border-t border-blue-100">
                                        <p>Đơn xác nhận: <strong className="text-gray-900">{m.confirmedBookings || 0} / {m.totalBookings || 0}</strong></p>
                                        <p>Hoa hồng Admin ({commissionPct}%): <strong className="text-emerald-700">+{Number(m.platformCommission || 0).toLocaleString('vi-VN')} {currency}</strong></p>
                                        <p>Chủ nhà thực nhận ({ownerPct}%): <strong className="text-[#465FFF]">{Number(m.ownerPayout || 0).toLocaleString('vi-VN')} {currency}</strong></p>
                                    </div>
                                </div>

                                <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-2">
                                    <p className="text-xs font-bold text-emerald-700 uppercase">
                                        Tổng lũy kế từ trước tới nay
                                    </p>
                                    <p className="text-lg font-bold text-gray-900">
                                        {Number(a.grossRevenue || 0).toLocaleString('vi-VN')} {currency}
                                    </p>
                                    <div className="text-xs space-y-1 text-gray-600 pt-1 border-t border-emerald-100">
                                        <p>Tổng đơn xác nhận: <strong className="text-gray-900">{a.confirmedBookings || 0} / {a.totalBookings || 0}</strong></p>
                                        <p>Tổng hoa hồng Admin ({commissionPct}%): <strong className="text-emerald-700">+{Number(a.platformCommission || 0).toLocaleString('vi-VN')} {currency}</strong></p>
                                        <p>Tổng chủ nhà nhận ({ownerPct}%): <strong className="text-[#465FFF]">{Number(a.ownerPayout || 0).toLocaleString('vi-VN')} {currency}</strong></p>
                                        <p>VNPay / Tại chỗ: <strong className="text-gray-800">{Number(a.onlineRevenue || 0).toLocaleString('vi-VN')}</strong> / {Number(a.payAtHotelRevenue || 0).toLocaleString('vi-VN')} {currency}</p>
                                    </div>
                                </div>
                            </div>

                            <RevenueChart
                                data={selectedHotel.monthlyRevenue || []}
                                currency={currency}
                                title={`Doanh thu 6 tháng — ${selectedHotel.name}`}
                                subtitle="Thống kê các đơn đặt phòng đã xác nhận trong 6 tháng gần nhất"
                            />

                            <div className="flex justify-end pt-2 border-t border-gray-100">
                                <button
                                    type="button"
                                    onClick={() => setSelectedHotel(null)}
                                    className="px-4 py-2 rounded-xl border border-gray-300 text-gray-700 text-xs font-semibold hover:bg-gray-50 cursor-pointer"
                                >
                                    Đóng
                                </button>
                            </div>
                        </div>
                    </div>
                );
            })()}
        </div>
    );
};

export default AdminRevenue;
