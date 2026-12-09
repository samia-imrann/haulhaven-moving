import { useMemo, useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import AdminLogin from '../components/AdminLogin';
import StatusBadge from '../components/StatusBadge';

const STATUSES = ['New', 'Pending', 'Confirmed', 'Completed', 'Cancelled'];

const formatDate = (iso) =>
    new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', {
        day: '2-digit', month: 'short', year: 'numeric',
    });

const formatDateTime = (iso) =>
    new Date(iso).toLocaleString('en-US', {
        day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
    });

function StatCard({ label, value, accent }) {
    return (
        <div className="rounded-2xl border border-[#E3E8EF] bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: accent }} />
                <p className="text-xs font-bold uppercase tracking-wider text-[#8A99A8]">{label}</p>
            </div>
            <p className="mt-3 text-4xl font-bold text-[#102A43]">{value}</p>
        </div>
    );
}

export default function AdminDashboard() {
    const [admin, setAdmin] = useState(null);
    const [requests, setRequests] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [dateFilter, setDateFilter] = useState('');

    const [selectedId, setSelectedId] = useState(null);
    const [draftStatus, setDraftStatus] = useState('');

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            if (session) setAdmin(session.user);
            else setIsLoading(false);
        });

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setAdmin(session?.user ?? null);
            if (!session) setIsLoading(false);
        });

        return () => subscription.unsubscribe();
    }, []);

    useEffect(() => {
        if (!admin) return;

        const fetchBookings = async () => {
            const { data, error } = await supabase
                .from('bookings')
                .select('*')
                .order('created_at', { ascending: false });

            if (!error && data) setRequests(data);
            setIsLoading(false);
        };

        fetchBookings();
    }, [admin]);

    const stats = useMemo(() => ({
        total: requests.length,
        new: requests.filter((r) => r.status === 'New').length,
        confirmed: requests.filter((r) => r.status === 'Confirmed').length,
        completed: requests.filter((r) => r.status === 'Completed').length,
    }), [requests]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return requests.filter((r) => {
            const matchesQuery = !q || [r.ref_id, r.full_name, r.email, r.phone].some((v) => v?.toLowerCase().includes(q));
            const matchesStatus = statusFilter === 'All' || r.status === statusFilter;
            const matchesDate = !dateFilter || r.move_date === dateFilter;
            return matchesQuery && matchesStatus && matchesDate;
        });
    }, [requests, search, statusFilter, dateFilter]);

    const selected = requests.find((r) => r.id === selectedId) || null;

    const openRequest = (request) => {
        setSelectedId(request.id);
        setDraftStatus(request.status);
    };

    const saveStatus = async () => {
        if (!selected) return;
        const { error } = await supabase.from('bookings').update({ status: draftStatus }).eq('id', selected.id);
        if (!error) {
            setRequests((prev) => prev.map((r) => (r.id === selected.id ? { ...r, status: draftStatus } : r)));
            setSelectedId(null);
        } else {
            alert("Failed to update status");
        }
    };

    const clearFilters = () => {
        setSearch('');
        setStatusFilter('All');
        setDateFilter('');
    };

    const handleSignOut = async () => {
        await supabase.auth.signOut();
    };

    if (!admin) return <AdminLogin onSignIn={setAdmin} />;
    if (isLoading) return <div className="flex min-h-screen items-center justify-center bg-[#F5F7FA] text-[#102A43] font-bold">Loading dashboard...</div>;

    return (
        <div className="min-h-screen bg-[#F5F7FA] pb-12">

            {/* Rich Navy Header */}
            <header className="bg-[#102A43] px-4 py-8 sm:px-6 lg:px-8 shadow-md">
                <div className="mx-auto max-w-7xl flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        {/* Using the actual logo, assuming it looks good on dark backgrounds. If not, you can use the white text fallback */}
                        <img src="/logo.png" alt="HaulHaven" className="h-12 w-auto bg-white rounded-lg p-1" />
                        <div>
                            <h1 className="text-2xl font-bold text-white">Booking Dashboard</h1>
                            <p className="mt-1 text-sm text-[#C6D3E0]">Manage incoming moving quote requests</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <span className="hidden text-sm font-medium text-[#C6D3E0] sm:block">{admin.email}</span>
                        <button
                            onClick={handleSignOut}
                            className="rounded-xl border border-[#F4B942] bg-[#F4B942] px-5 py-2.5 text-sm font-bold text-[#102A43] shadow-sm transition hover:bg-yellow-500"
                        >
                            Sign out
                        </button>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">

                {/* STATS CARDS */}
                <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                    <StatCard label="Total" value={stats.total} accent="#102A43" />
                    <StatCard label="New" value={stats.new} accent="#2F80ED" />
                    <StatCard label="Confirmed" value={stats.confirmed} accent="#0B7A4B" />
                    <StatCard label="Completed" value={stats.completed} accent="#8A99A8" />
                </div>

                {/* TABLE CARD */}
                <div className="mt-8 rounded-2xl border border-[#E3E8EF] bg-white shadow-md overflow-hidden">

                    {/* Toolbar */}
                    <div className="flex flex-col gap-3 border-b border-[#EDF1F6] bg-[#F9FAFC] p-5 sm:flex-row sm:items-center">
                        <div className="relative flex-1">
                            <svg className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9AA9B8]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                                <circle cx="11" cy="11" r="7" /><path strokeLinecap="round" d="M20 20l-3.5-3.5" />
                            </svg>
                            <input
                                type="search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search name, phone, email or ref ID…"
                                className="w-full rounded-xl border border-[#DCE3EB] bg-white py-2.5 pl-10 pr-4 text-sm text-[#102A43] outline-none transition focus:border-[#F4B942] focus:ring-2 focus:ring-[#F4B942]/30"
                            />
                        </div>

                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="rounded-xl border border-[#DCE3EB] bg-white px-3 py-2.5 text-sm font-semibold text-[#102A43] outline-none transition focus:border-[#F4B942] focus:ring-2 focus:ring-[#F4B942]/30"
                        >
                            <option value="All">All statuses</option>
                            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>

                        <input
                            type="date"
                            value={dateFilter}
                            onChange={(e) => setDateFilter(e.target.value)}
                            className="rounded-xl border border-[#DCE3EB] bg-white px-3 py-2.5 text-sm font-semibold text-[#102A43] outline-none transition focus:border-[#F4B942] focus:ring-2 focus:ring-[#F4B942]/30"
                        />

                        <button
                            onClick={clearFilters}
                            className="rounded-xl border border-[#DCE3EB] px-4 py-2.5 text-sm font-bold text-[#526579] transition hover:bg-[#E3E8EF]"
                        >
                            Reset
                        </button>
                    </div>

                    {/* Table */}
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[800px] text-left text-sm">
                            <thead>
                                <tr className="border-b border-[#E3E8EF] bg-[#F5F7FA] text-xs uppercase tracking-wider text-[#102A43]">
                                    <th className="px-6 py-4 font-bold">Ref ID</th>
                                    <th className="px-6 py-4 font-bold">Customer</th>
                                    <th className="px-6 py-4 font-bold">Move date</th>
                                    <th className="px-6 py-4 font-bold">Service</th>
                                    <th className="px-6 py-4 font-bold">Status</th>
                                    <th className="px-6 py-4" />
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#EDF1F6]">
                                {filtered.map((r) => (
                                    <tr key={r.id} onClick={() => openRequest(r)} className="cursor-pointer transition hover:bg-[#F9FAFC]">
                                        <td className="whitespace-nowrap px-6 py-4 font-bold text-[#102A43]">{r.ref_id}</td>
                                        <td className="px-6 py-4">
                                            <p className="font-bold text-[#102A43]">{r.full_name}</p>
                                            <p className="text-xs text-[#8A99A8]">{r.email}</p>
                                        </td>
                                        <td className="whitespace-nowrap px-6 py-4 font-medium text-[#526579]">{formatDate(r.move_date)}</td>
                                        <td className="whitespace-nowrap px-6 py-4 font-medium text-[#526579]">{r.service_type}</td>
                                        <td className="px-6 py-4"><StatusBadge status={r.status} /></td>
                                        <td className="px-6 py-4 text-right">
                                            <span className="text-xs font-bold text-[#102A43] hover:text-[#F4B942]">View →</span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {filtered.length === 0 && (
                        <div className="px-6 py-16 text-center">
                            <p className="text-base font-bold text-[#102A43]">No requests match your filters</p>
                            <p className="mt-1 text-sm text-[#8A99A8]">Try a different search term or reset the filters.</p>
                        </div>
                    )}

                    <div className="border-t border-[#EDF1F6] px-6 py-4 text-xs font-bold text-[#8A99A8]">
                        Showing {filtered.length} of {requests.length} requests
                    </div>
                </div>

            </main>

            {/* DETAIL MODAL */}
            {selected && (
                <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[#102A43]/60 backdrop-blur-sm p-0 sm:items-center sm:p-4">
                    <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
                        <div className="sticky top-0 flex items-start justify-between gap-4 border-b border-[#EDF1F6] bg-white px-6 py-5">
                            <div>
                                <p className="text-xs font-bold uppercase tracking-wider text-[#8A99A8]">Request Details</p>
                                <h2 className="text-xl font-bold text-[#102A43]">{selected.ref_id}</h2>
                            </div>
                            <button onClick={() => setSelectedId(null)} className="rounded-xl p-2 text-[#8A99A8] transition hover:bg-[#F5F7FA] hover:text-[#102A43]">
                                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                                    <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
                                </svg>
                            </button>
                        </div>

                        <div className="px-6 py-6">
                            <div className="flex flex-wrap items-center gap-3">
                                <StatusBadge status={selected.status} />
                                <span className="text-xs font-medium text-[#8A99A8]">Submitted {formatDateTime(selected.created_at)}</span>
                            </div>

                            <dl className="mt-6 divide-y divide-[#EDF1F6] text-sm">
                                {[
                                    ['Customer', selected.full_name],
                                    ['Email', selected.email],
                                    ['Phone', selected.phone],
                                    ['Move date', formatDate(selected.move_date)],
                                    ['Service type', selected.service_type],
                                    ['Property size', selected.property_size || '—'],
                                    ['Pickup address', selected.pickup_address],
                                    ['Destination address', selected.destination_address],
                                    ['Notes', selected.notes || '—'],
                                ].map(([label, value]) => (
                                    <div key={label} className="grid grid-cols-3 gap-4 py-3">
                                        <dt className="text-[#8A99A8] font-medium">{label}</dt>
                                        <dd className="col-span-2 font-bold text-[#102A43]">{value}</dd>
                                    </div>
                                ))}
                            </dl>

                            <div className="mt-8 rounded-2xl border border-[#E3E8EF] bg-[#F9FAFC] p-5">
                                <label className="mb-3 block text-xs font-bold uppercase tracking-wider text-[#8A99A8]">
                                    Update Status
                                </label>
                                <div className="flex flex-col gap-3 sm:flex-row">
                                    <select
                                        value={draftStatus}
                                        onChange={(e) => setDraftStatus(e.target.value)}
                                        className="flex-1 rounded-xl border border-[#DCE3EB] bg-white px-3 py-3 text-sm font-semibold text-[#102A43] outline-none transition focus:border-[#F4B942] focus:ring-2 focus:ring-[#F4B942]/30"
                                    >
                                        {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                    <button
                                        onClick={saveStatus}
                                        disabled={draftStatus === selected.status}
                                        className="rounded-xl bg-[#F4B942] px-6 py-3 text-sm font-bold text-[#102A43] shadow-sm transition hover:bg-[#E9AB2E] disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        Save Status
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}