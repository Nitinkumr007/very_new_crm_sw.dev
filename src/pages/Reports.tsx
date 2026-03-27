import { useState, useEffect } from 'react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, Legend
} from 'recharts';
import { Calendar, Search, Download, FileText, Users, Shield, Workflow, UserCheck, ArrowLeft, ChevronLeft, ChevronRight, Filter, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTickets } from '../context/TicketContext';
// import {
//     calculateTicketVolumeByDay,
//     calculateStatusDistribution,
//     calculatePriorityDistribution,
//     calculateCategoryDistribution
// } from '../lib/analytics';

// Define LoginLog type based on usage
interface LoginLog {
    Login_ID: number;
    Login_Time: string;
    Full_Name: string;
    User_Code: string;
    Login_Status: string;
    IP_Address?: string;
    Device_Info?: string;
}

interface PerformanceData {
    Full_Name: string;
    Resolved_Tickets: number;
    Open_Tickets: number;
    Total_Assigned: number;
    Avg_Resolution_Hours: number | null;
}

interface SLAData {
    Ticket_No: string;
    Subject: string;
    Assigned_To: string;
    sla_hours: number;
    Hours_Open: number;
    SLA_Status: 'Within SLA' | 'Breached';
}

const initialLoginLogs: LoginLog[] = [];

export default function Reports() {
    // ... (keep existing imports)
    // New state for new reports
    const [performanceData, setPerformanceData] = useState<PerformanceData[]>([]);
    const [slaData, setSlaData] = useState<SLAData[]>([]);
    const [escalationLogs, setEscalationLogs] = useState<any[]>([]);
    const [activeTab, setActiveTab] = useState<'overview' | 'data' | 'performance' | 'sla' | 'login-logs' | 'escalation-logs' | 'masters'>('overview');

    // Master View State
    const [masterData, setMasterData] = useState<any[] | null>(null);
    const [masterColumns, setMasterColumns] = useState<string[]>([]);
    const [masterName, setMasterName] = useState<string>('');
    const [masterFilters, setMasterFilters] = useState<Record<string, string>>({});
    const [masterPage, setMasterPage] = useState(1);
    const [masterRowsPerPage, setMasterRowsPerPage] = useState<number | 'all'>(20);

    // Restore missing state
    const [searchTerm, setSearchTerm] = useState('');
    const [dateRange, setDateRange] = useState({ start: '', end: '' });
    const { tickets } = useTickets();
    const [loginLogs, setLoginLogs] = useState<LoginLog[]>(initialLoginLogs);

    useEffect(() => {
        if (activeTab === 'performance') {
            fetch('/api/reports-analytics/user-performance')
                .then(res => res.json())
                .then(data => setPerformanceData(data))
                .catch(err => console.error('Error fetching performance:', err));
        }
        if (activeTab === 'sla') {
            fetch('/api/reports-analytics/sla-status')
                .then(res => res.json())
                .then(data => setSlaData(data))
                .catch(err => console.error('Error fetching SLA:', err));
        }
        if (activeTab === 'escalation-logs') {
            fetch('/api/masters/escalation-log')
                .then(res => res.json())
                .then(data => setEscalationLogs(data))
                .catch(err => console.error('Error fetching escalation logs:', err));
        }
    }, [activeTab]);

    // Mock data for graphs (only keeping what is used)
    const ticketVolumeData = [
        { name: 'Mon', tickets: 4 },
        { name: 'Tue', tickets: 7 },
        { name: 'Wed', tickets: 5 },
        { name: 'Thu', tickets: 11 },
        { name: 'Fri', tickets: 9 },
        { name: 'Sat', tickets: 3 },
        { name: 'Sun', tickets: 2 },
    ];

    const statusData = [
        { name: 'Open', value: tickets.filter(t => (t.status || '').toLowerCase() === 'open').length, color: '#ef4444' },
        { name: 'In Progress', value: tickets.filter(t => (t.status || '').toLowerCase() === 'in-progress').length, color: '#f59e0b' },
        { name: 'Resolved', value: tickets.filter(t => (t.status || '').toLowerCase() === 'resolved').length, color: '#10b981' },
        { name: 'Closed', value: tickets.filter(t => (t.status || '').toLowerCase() === 'closed').length, color: '#64748b' },
    ];

    // Priority Distribution
    const priorityCounts = tickets.reduce((acc, ticket) => {
        const priority = (ticket.priority || 'Medium');
        acc[priority] = (acc[priority] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const priorityData = Object.keys(priorityCounts).map(key => ({
        name: key,
        value: priorityCounts[key],
        color: key.toLowerCase() === 'high' ? '#ef4444' : key.toLowerCase() === 'medium' ? '#f59e0b' : '#3b82f6'
    }));

    // Complaint Type Distribution
    const typeCounts = tickets.reduce((acc, ticket) => {
        const type = ticket.complaintType || 'Uncategorized';
        acc[type] = (acc[type] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const typeData = Object.keys(typeCounts).map(key => ({
        name: key,
        count: typeCounts[key]
    })).sort((a, b) => b.count - a.count).slice(0, 5); // Top 5

    // Average Resolution Time (Hours)
    const resolvedTickets = tickets.filter(t => t.status === 'resolved' || t.status === 'closed');
    const totalResolutionTime = resolvedTickets.reduce((acc, ticket) => {
        const start = new Date(ticket.createdAt).getTime();
        const end = new Date(ticket.updatedAt).getTime();
        return acc + (end - start);
    }, 0);
    const avgResolutionHours = resolvedTickets.length > 0
        ? Math.round(totalResolutionTime / resolvedTickets.length / (1000 * 60 * 60))
        : 0;

    // Aging Tickets (> 7 Days Open)
    const agingTickets = tickets.filter(t => {
        if (t.status === 'resolved' || t.status === 'closed') return false;
        const created = new Date(t.createdAt).getTime();
        const diffDays = (Date.now() - created) / (1000 * 60 * 60 * 24);
        return diffDays > 7;
    }).length;

    useEffect(() => {
        const fetchLoginLogs = async () => {
            try {
                const response = await fetch('/api/reports/login-log');
                if (response.ok) {
                    const data = await response.json();
                    setLoginLogs(data);
                }
            } catch (error) {
                console.error('Error fetching login logs:', error);
            }
        };

        if (activeTab === 'login-logs') {
            fetchLoginLogs();
        }
    }, [activeTab]);

    // Filter Logic
    const filteredData = tickets.filter(ticket => {
        const matchesSearch = ticket.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            ticket.ticketNo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            ticket.id.toString().includes(searchTerm);

        if (!dateRange.start && !dateRange.end) return matchesSearch;

        const ticketDate = new Date(ticket.createdAt).setHours(0, 0, 0, 0);
        const startDate = dateRange.start ? new Date(dateRange.start).setHours(0, 0, 0, 0) : null;
        const endDate = dateRange.end ? new Date(dateRange.end).setHours(0, 0, 0, 0) : null;

        if (startDate && ticketDate < startDate) return false;
        if (endDate && ticketDate > endDate) return false;

        return matchesSearch;
    });

    // Excel Export Logic
    const downloadExcel = (data: unknown[], fileName: string) => {
        import('xlsx').then(XLSX => {
            const worksheet = XLSX.utils.json_to_sheet(data);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Report");
            XLSX.writeFile(workbook, `${fileName}_${new Date().toISOString().split('T')[0]}.xlsx`);
        });
    };

    const loadMaster = async (url: string, name: string) => {
        try {
            const res = await fetch(url);
            const data = await res.json();
            setMasterData(data);
            setMasterName(name);
            if (data && data.length > 0) {
                setMasterColumns(Object.keys(data[0]));
            } else {
                setMasterColumns([]);
            }
            setMasterFilters({});
            setMasterPage(1);
        } catch (error) {
            console.error('Error loading master data:', error);
        }
    };

    const filteredMasterData = (masterData || []).filter(row => {
        return Object.entries(masterFilters).every(([key, value]) => {
            if (!value) return true;
            const rowVal = String(row[key] || '').toLowerCase();
            return rowVal.includes(value.toLowerCase());
        });
    });

    const totalMasterRows = filteredMasterData.length;
    const totalMasterPages = masterRowsPerPage === 'all' ? 1 : Math.ceil(totalMasterRows / (masterRowsPerPage as number));
    const currentMasterData = masterRowsPerPage === 'all' 
        ? filteredMasterData 
        : filteredMasterData.slice((masterPage - 1) * (masterRowsPerPage as number), masterPage * (masterRowsPerPage as number));

    return (
        <div className="space-y-6 fade-in">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Reports & Analytics</h1>
                    <p className="text-slate-500 mt-1">Manage queues, view data, and analyze metrics.</p>
                </div>
                <div className="flex items-center bg-white/50 p-1 rounded-xl border border-slate-200 backdrop-blur-sm overflow-x-auto">
                    {(['overview', 'data', 'performance', 'sla', 'login-logs', 'escalation-logs', 'masters'] as const).map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 whitespace-nowrap ${activeTab === tab
                                ? 'bg-white text-indigo-600 shadow-sm'
                                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100/50'
                                }`}
                        >
                            {tab.charAt(0).toUpperCase() + tab.slice(1).replace('-', ' ')}
                        </button>
                    ))}
                </div>
            </div>

            <AnimatePresence mode="wait">
                <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                >
                    {activeTab === 'overview' && (
                        <div className="space-y-6">
                            {/* Key Metrics Row */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                <div className="glass-card p-6 flex flex-col justify-between h-32 relative overflow-hidden group">
                                    <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-50 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110"></div>
                                    <div>
                                        <div className="text-sm font-medium text-slate-500 mb-1">Total Tickets</div>
                                        <div className="text-3xl font-bold text-slate-800">{tickets.length}</div>
                                    </div>
                                    <div className="text-xs text-indigo-600 font-medium flex items-center gap-1">
                                        All Time
                                    </div>
                                </div>
                                <div className="glass-card p-6 flex flex-col justify-between h-32 relative overflow-hidden group">
                                    <div className="absolute top-0 right-0 w-24 h-24 bg-pink-50 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110"></div>
                                    <div>
                                        <div className="text-sm font-medium text-slate-500 mb-1">Open Tickets</div>
                                        <div className="text-3xl font-bold text-slate-800">
                                            {tickets.filter(t => (t.status || '').toLowerCase() === 'open').length}
                                        </div>
                                    </div>
                                    <div className="text-xs text-red-500 font-medium flex items-center gap-1">
                                        Active
                                    </div>
                                </div>
                                <div className="glass-card p-6 flex flex-col justify-between h-32 relative overflow-hidden group">
                                    <div className="absolute top-0 right-0 w-24 h-24 bg-green-50 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110"></div>
                                    <div>
                                        <div className="text-sm font-medium text-slate-500 mb-1">Resolved</div>
                                        <div className="text-3xl font-bold text-slate-800">
                                            {tickets.filter(t => (t.status || '').toLowerCase() === 'resolved' || (t.status || '').toLowerCase() === 'closed').length}
                                        </div>
                                    </div>
                                    <div className="text-xs text-green-600 font-medium flex items-center gap-1">
                                        Completed
                                    </div>
                                </div>
                                <div className="glass-card p-6 flex flex-col justify-between h-32 relative overflow-hidden group">
                                    <div className="absolute top-0 right-0 w-24 h-24 bg-amber-50 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110"></div>
                                    <div>
                                        <div className="text-sm font-medium text-slate-500 mb-1">Avg Resolution</div>
                                        <div className="text-3xl font-bold text-slate-800">{avgResolutionHours}</div>
                                    </div>
                                    <div className="text-xs text-slate-400 font-medium flex items-center gap-1">
                                        Hours
                                    </div>
                                </div>
                                <div className="glass-card p-6 flex flex-col justify-between h-32 relative overflow-hidden group">
                                    <div className="absolute top-0 right-0 w-24 h-24 bg-red-50 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110"></div>
                                    <div>
                                        <div className="text-sm font-medium text-slate-500 mb-1">Aging Tickets</div>
                                        <div className="text-3xl font-bold text-slate-800">{agingTickets}</div>
                                    </div>
                                    <div className="text-xs text-red-500 font-medium flex items-center gap-1">
                                        &gt; 7 Days Open
                                    </div>
                                </div>
                            </div>

                            {/* Charts Row */}
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                <div className="glass-card p-6">
                                    <div className="flex justify-between items-center mb-6">
                                        <h3 className="text-lg font-semibold text-slate-800">Weekly Volume</h3>
                                    </div>
                                    <div className="h-80 w-full">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={ticketVolumeData}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                                <XAxis dataKey="name" stroke="#64748b" tickLine={false} axisLine={false} />
                                                <YAxis stroke="#64748b" tickLine={false} axisLine={false} />
                                                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                                                <Bar dataKey="tickets" fill="#6366f1" radius={[6, 6, 0, 0]} barSize={40} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>

                                <div className="glass-card p-6">
                                    <h3 className="text-lg font-semibold text-slate-800 mb-6">Status Distribution</h3>
                                    <div className="h-80 w-full">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Pie
                                                    data={statusData}
                                                    cx="50%"
                                                    cy="50%"
                                                    innerRadius={80}
                                                    outerRadius={110}
                                                    paddingAngle={5}
                                                    dataKey="value"
                                                >
                                                    {statusData.map((entry, index) => (
                                                        <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
                                                    ))}
                                                </Pie>
                                                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                                                <Legend iconType="circle" verticalAlign="middle" align="right" layout="vertical" />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                            </div>

                            {/* Second Row of Charts */}
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                <div className="glass-card p-6">
                                    <h3 className="text-lg font-semibold text-slate-800 mb-6">Priority Distribution</h3>
                                    <div className="h-80 w-full">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Pie
                                                    data={priorityData}
                                                    cx="50%"
                                                    cy="50%"
                                                    innerRadius={60}
                                                    outerRadius={90}
                                                    paddingAngle={5}
                                                    dataKey="value"
                                                >
                                                    {priorityData.map((entry, index) => (
                                                        <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
                                                    ))}
                                                </Pie>
                                                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                                                <Legend iconType="circle" verticalAlign="middle" align="right" layout="vertical" />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>

                                <div className="glass-card p-6">
                                    <div className="flex justify-between items-center mb-6">
                                        <h3 className="text-lg font-semibold text-slate-800">Complaint Types (Top 5)</h3>
                                    </div>
                                    <div className="h-80 w-full">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={typeData} layout="vertical">
                                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                                                <XAxis type="number" stroke="#64748b" tickLine={false} axisLine={false} />
                                                <YAxis dataKey="name" type="category" width={100} stroke="#64748b" tickLine={false} axisLine={false} />
                                                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                                                <Bar dataKey="count" fill="#8b5cf6" radius={[0, 6, 6, 0]} barSize={20} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'data' && (
                        <div className="glass-card p-6">
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mb-8">
                                <div className="md:col-span-12 lg:col-span-4 relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                    <input
                                        type="text"
                                        placeholder="Search by ID or Title..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border-none focus:bg-white focus:ring-2 focus:ring-indigo-100 transition-all text-sm"
                                    />
                                </div>
                                <div className="md:col-span-8 lg:col-span-6 flex gap-2">
                                    <div className="relative flex-1">
                                        <div className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none">
                                            <Calendar className="w-4 h-4" />
                                        </div>
                                        <input
                                            type="date"
                                            value={dateRange.start}
                                            onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                                            className="w-full pl-10 pr-2 py-2.5 rounded-xl bg-slate-50 border-none focus:bg-white focus:ring-2 focus:ring-indigo-100 transition-all text-sm text-slate-600"
                                        />
                                    </div>
                                    <span className="self-center text-slate-400">-</span>
                                    <div className="relative flex-1">
                                        <div className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none">
                                            <Calendar className="w-4 h-4" />
                                        </div>
                                        <input
                                            type="date"
                                            value={dateRange.end}
                                            onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                                            className="w-full pl-10 pr-2 py-2.5 rounded-xl bg-slate-50 border-none focus:bg-white focus:ring-2 focus:ring-indigo-100 transition-all text-sm text-slate-600"
                                        />
                                    </div>
                                </div>
                                <div className="md:col-span-4 lg:col-span-2 flex justify-end">
                                    <button
                                        onClick={() => {
                                            const exportData = filteredData.map(ticket => ({
                                                id: ticket.id,
                                                ticketNo: ticket.ticketNo,
                                                title: ticket.title,
                                                description: ticket.description,
                                                status: ticket.status,
                                                priority: ticket.priority,
                                                createdAt: ticket.createdAt,
                                                updatedAt: ticket.updatedAt,
                                                customer: ticket.customer?.name || ticket.customerName || '',
                                                assignedTo: ticket.assignedTo?.name || '',
                                                createdBy: ticket.createdBy?.name || '',
                                                tags: Array.isArray(ticket.tags) ? ticket.tags.join(', ') : (ticket.tags || ''),
                                                complaintTypeId: ticket.complaintTypeId,
                                                complaintType: ticket.complaintType,
                                                asm: ticket.asm,
                                                asm_name: ticket.asm_name,
                                                rsm: ticket.rsm || '',
                                                rsm_name: ticket.rsm_name || '',
                                                closingRemarks: ticket.closingRemarks || '',
                                                closedBy: ticket.closedBy || '',
                                                closedAt: ticket.closedAt || ''
                                            }));
                                            downloadExcel(exportData, 'Ticket_Report');
                                        }}
                                        className="flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-medium transition-colors shadow-lg shadow-green-500/20 w-full"
                                    >
                                        <Download className="w-4 h-4" />
                                        Export
                                    </button>
                                </div>
                            </div>

                            <div className="overflow-x-auto rounded-lg border border-slate-100">
                                <table className="w-full">
                                    <thead className="bg-slate-50">
                                        <tr>
                                            <th className="text-left py-4 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Date</th>
                                            <th className="text-left py-4 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Ticket No</th>
                                            <th className="text-left py-4 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Subject</th>
                                            <th className="text-left py-4 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Customer</th>
                                            <th className="text-left py-4 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50 bg-white">
                                        {filteredData.map((ticket) => (
                                            <tr key={ticket.id} className="hover:bg-slate-50/50 transition-colors">
                                                <td className="py-3 px-4 text-sm text-slate-600">
                                                    {new Date(ticket.createdAt).toLocaleDateString()}
                                                </td>
                                                <td className="py-3 px-4 text-sm font-medium text-slate-800">
                                                    {ticket.ticketNo || ticket.id}
                                                </td>
                                                <td className="py-3 px-4 text-sm text-slate-800">
                                                    {ticket.title}
                                                </td>
                                                <td className="py-3 px-4 text-sm text-slate-600">
                                                    {ticket.customer?.name || ticket.customerName || '-'}
                                                </td>
                                                <td className="py-3 px-4">
                                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${(ticket.status || '').toLowerCase() === 'open' ? 'bg-red-100 text-red-700' :
                                                        (ticket.status || '').toLowerCase() === 'resolved' ? 'bg-green-100 text-green-700' :
                                                            (ticket.status || '').toLowerCase() === 'closed' ? 'bg-slate-100 text-slate-700' :
                                                                'bg-yellow-100 text-yellow-700'
                                                        }`}>
                                                        {ticket.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                        {filteredData.length === 0 && (
                                            <tr>
                                                <td colSpan={5} className="py-8 text-center text-slate-400">
                                                    No records found for the selected criteria.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {activeTab === 'performance' && (
                        <div className="space-y-6">
                            <div className="glass-card p-6">
                                <h2 className="text-xl font-bold text-slate-800 mb-4">User Performance</h2>
                                <div className="h-80 w-full mb-8">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={performanceData} layout="vertical" margin={{ left: 20 }}>
                                            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                                            <XAxis type="number" />
                                            <YAxis dataKey="Full_Name" type="category" width={120} />
                                            <Tooltip />
                                            <Legend />
                                            <Bar dataKey="Resolved_Tickets" name="Resolved" fill="#10b981" />
                                            <Bar dataKey="Open_Tickets" name="Open" fill="#ef4444" />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm text-left">
                                        <thead className="bg-slate-50 font-bold text-slate-500">
                                            <tr>
                                                <th className="p-3">User</th>
                                                <th className="p-3">Total Assigned</th>
                                                <th className="p-3">Open</th>
                                                <th className="p-3">Resolved</th>
                                                <th className="p-3">Avg Resolution (Hrs)</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {performanceData.map((user, i) => (
                                                <tr key={i} className="border-b hover:bg-slate-50">
                                                    <td className="p-3 font-medium">{user.Full_Name}</td>
                                                    <td className="p-3">{user.Total_Assigned}</td>
                                                    <td className="p-3 text-red-600">{user.Open_Tickets}</td>
                                                    <td className="p-3 text-green-600">{user.Resolved_Tickets}</td>
                                                    <td className="p-3">{user.Avg_Resolution_Hours || '-'}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'sla' && (
                        <div className="glass-card p-6">
                            <h2 className="text-xl font-bold text-slate-800 mb-4">SLA Compliance</h2>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                                <div className="p-4 bg-red-50 rounded-xl border border-red-100">
                                    <div className="text-sm text-red-600 font-medium">Breached Tickets</div>
                                    <div className="text-2xl font-bold text-red-800">{slaData.filter(d => d.SLA_Status === 'Breached').length}</div>
                                </div>
                                <div className="p-4 bg-green-50 rounded-xl border border-green-100">
                                    <div className="text-sm text-green-600 font-medium">Within SLA</div>
                                    <div className="text-2xl font-bold text-green-800">{slaData.filter(d => d.SLA_Status === 'Within SLA').length}</div>
                                </div>
                            </div>
                            <h3 className="font-semibold text-slate-700 mb-2">Breach Details</h3>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-slate-50 font-bold text-slate-500">
                                        <tr>
                                            <th className="p-3">Ticket No</th>
                                            <th className="p-3">Subject</th>
                                            <th className="p-3">Assigned To</th>
                                            <th className="p-3">SLA (Hrs)</th>
                                            <th className="p-3">Hours Open</th>
                                            <th className="p-3">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {slaData.map((t, i) => (
                                            <tr key={i} className={`border-b hover:bg-slate-50 ${t.SLA_Status === 'Breached' ? 'bg-red-50/30' : ''}`}>
                                                <td className="p-3 font-medium">{t.Ticket_No}</td>
                                                <td className="p-3">{t.Subject}</td>
                                                <td className="p-3">{t.Assigned_To || 'Unassigned'}</td>
                                                <td className="p-3">{t.sla_hours}</td>
                                                <td className="p-3 font-bold">{t.Hours_Open}</td>
                                                <td className="p-3">
                                                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${t.SLA_Status === 'Breached' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                                        {t.SLA_Status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {activeTab === 'login-logs' && (
                        <div className="glass-card p-6">
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-xl font-bold text-slate-800">User Login Logs</h2>
                                <button
                                    onClick={() => downloadExcel(loginLogs, 'Login_Logs')}
                                    className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-lg text-sm font-medium transition-colors"
                                >
                                    <Download className="w-4 h-4" /> Export Log
                                </button>
                            </div>
                            <div className="overflow-x-auto rounded-lg border border-slate-100">
                                <table className="w-full">
                                    <thead className="bg-slate-50">
                                        <tr>
                                            <th className="text-left py-4 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Time</th>
                                            <th className="text-left py-4 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider">User</th>
                                            <th className="text-left py-4 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                                            <th className="text-left py-4 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider">IP / Device</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50 bg-white">
                                        {loginLogs.map((log) => (
                                            <tr key={log.Login_ID} className="hover:bg-slate-50/50 transition-colors">
                                                <td className="py-3 px-4 text-sm text-slate-600">
                                                    {new Date(log.Login_Time).toLocaleString()}
                                                </td>
                                                <td className="py-3 px-4 text-sm font-medium text-slate-800">
                                                    {log.Full_Name}<br />
                                                    <span className="text-xs text-slate-400 font-normal">{log.User_Code}</span>
                                                </td>
                                                <td className="py-3 px-4">
                                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${log.Login_Status === 'Success' ? 'bg-green-100 text-green-800' :
                                                        log.Login_Status === 'Logged Out' ? 'bg-slate-100 text-slate-800' :
                                                            'bg-red-100 text-red-800'
                                                        }`}>
                                                        {log.Login_Status}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4 text-xs text-slate-500 max-w-xs truncate">
                                                    {log.IP_Address}<br />{log.Device_Info}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {activeTab === 'escalation-logs' && (
                        <div className="glass-card p-6">
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-xl font-bold text-slate-800">Ticket Escalation History</h2>
                                <button
                                    onClick={() => downloadExcel(escalationLogs, 'Escalation_Logs')}
                                    className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-lg text-sm font-medium transition-colors"
                                >
                                    <Download className="w-4 h-4" /> Export Export
                                </button>
                            </div>
                            <div className="overflow-x-auto rounded-lg border border-slate-100">
                                <table className="w-full">
                                    <thead className="bg-slate-50">
                                        <tr>
                                            <th className="text-left py-4 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Escalated At</th>
                                            <th className="text-left py-4 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Ticket</th>
                                            <th className="text-left py-4 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Level</th>
                                            <th className="text-left py-4 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Escalated To</th>
                                            <th className="text-left py-4 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Hours Pending</th>
                                            <th className="text-left py-4 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Email Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50 bg-white">
                                        {escalationLogs.map((log) => (
                                            <tr key={log.Log_ID} className="hover:bg-slate-50/50 transition-colors">
                                                <td className="py-3 px-4 text-sm text-slate-600">
                                                    {new Date(log.Escalated_At).toLocaleString()}
                                                </td>
                                                <td className="py-3 px-4 text-sm font-medium text-slate-800">
                                                    <div className="flex flex-col">
                                                        <span className="font-bold text-indigo-600">{log.Ticket_No}</span>
                                                        <span className="text-xs text-slate-500 truncate max-w-[200px]">{log.Subject}</span>
                                                    </div>
                                                </td>
                                                <td className="py-3 px-4 font-bold text-indigo-600">
                                                    {log.Level_Name}
                                                </td>
                                                <td className="py-3 px-4 text-xs text-slate-600 break-all max-w-[200px]">
                                                    {log.Escalated_To}
                                                </td>
                                                <td className="py-3 px-4 text-sm font-semibold text-red-600 text-center">
                                                    {log.Hours_Pending.toFixed(1)}h
                                                </td>
                                                <td className="py-3 px-4">
                                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${log.Email_Status === 'Sent' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                                        {log.Email_Status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                        {escalationLogs.length === 0 && (
                                            <tr>
                                                <td colSpan={6} className="py-12 text-center text-slate-500">
                                                    <div className="flex flex-col items-center justify-center gap-2">
                                                        <AlertTriangle className="w-8 h-8 text-slate-200" />
                                                        <p className="text-xs font-medium">No escalation history found</p>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {activeTab === 'masters' && (
                        <div className="space-y-6">
                            <AnimatePresence mode="wait">
                                {!masterData ? (
                                    <motion.div 
                                        key="master-list"
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -20 }}
                                        transition={{ duration: 0.2 }}
                                        className="grid grid-cols-1 md:grid-cols-2 gap-6"
                                    >
                                        <div className="glass-card p-6 border border-slate-200/60 shadow-sm">
                                            <h3 className="text-xl font-bold text-slate-800 mb-2">Master Data Reports</h3>
                                            <p className="text-sm text-slate-500 mb-6">Select a master listing to view and download.</p>
                                            <div className="space-y-3">
                                                {[
                                                    { name: 'Customer Master', url: '/api/customers', icon: Users, desc: 'All registered customers', color: 'blue' },
                                                    { name: 'All Tickets Dump', url: '/api/tickets', icon: FileText, desc: 'Complete ticket history', color: 'indigo' },
                                                    { name: 'ASM Master', url: '/api/masters/asm', icon: Shield, desc: 'Area Sales Managers listing', color: 'orange' },
                                                    { name: 'RSM Master', url: '/api/masters/rsm', icon: Workflow, desc: 'Regional Sales Managers listing', color: 'purple' },
                                                    { name: 'Complaint Type Master', url: '/api/masters/complaint-type', icon: FileText, desc: 'Types of complaints and SLA', color: 'red' },
                                                    { name: 'User Master', url: '/api/masters/user', icon: UserCheck, desc: 'System users and roles', color: 'green' }
                                                ].map((master, idx) => {
                                                    const Icon = master.icon;
                                                    return (
                                                        <button
                                                            key={idx}
                                                            onClick={() => loadMaster(master.url, master.name)}
                                                            className="w-full flex items-center gap-4 p-4 bg-slate-50/50 hover:bg-white hover:shadow-md border border-slate-200/60 rounded-xl transition-all text-left group"
                                                        >
                                                            <div className={`w-10 h-10 rounded-lg bg-${master.color}-100/50 text-${master.color}-600 flex items-center justify-center flex-shrink-0 group-hover:bg-${master.color}-100 transition-colors`}>
                                                                <Icon className="w-5 h-5" />
                                                            </div>
                                                            <div className="flex-1">
                                                                <div className="font-semibold text-slate-800">{master.name}</div>
                                                                <div className="text-xs text-slate-500 mt-0.5">{master.desc}</div>
                                                            </div>
                                                            <ChevronRight className={`w-5 h-5 text-slate-300 group-hover:text-${master.color}-600 group-hover:translate-x-1 transition-all`} />
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </motion.div>
                                ) : (
                                    <motion.div 
                                        key="master-grid"
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: 20 }}
                                        transition={{ duration: 0.2 }}
                                        className="glass-card p-0 flex flex-col h-auto max-h-[calc(100vh-12rem)] min-h-[400px] border border-slate-200/60 shadow-sm overflow-hidden bg-white"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-4 p-4 border-b border-slate-100 bg-white">
                                            <div className="flex items-center gap-3">
                                                <button 
                                                    onClick={() => setMasterData(null)}
                                                    className="p-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-all text-slate-500 hover:text-slate-800 shadow-sm"
                                                >
                                                    <ArrowLeft className="w-4 h-4" />
                                                </button>
                                                <div>
                                                    <h3 className="text-lg font-bold text-slate-800 tracking-tight leading-none">{masterName}</h3>
                                                    <div className="flex items-center gap-1.5 mt-1">
                                                        <span className="flex h-1.5 w-1.5 rounded-full bg-green-500"></span>
                                                        <span className="text-[11px] font-medium text-slate-500">{totalMasterRows} records found</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => downloadExcel(filteredMasterData, masterName.replace(/ /g, '_'))}
                                                className="flex items-center gap-2 px-3 py-1.5 bg-green-600 hover:bg-green-700 active:bg-green-800 text-white rounded-lg text-xs font-medium transition-all shadow-sm"
                                            >
                                                <Download className="w-3.5 h-3.5" /> Download Excel
                                            </button>
                                        </div>

                                        <div className="flex-1 overflow-auto bg-white">
                                            <table className="w-full text-sm text-left border-collapse">
                                                <thead className="text-[11px] text-slate-500 bg-slate-50/80 backdrop-blur-sm sticky top-0 z-10 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
                                                    <tr>
                                                        {masterColumns.map((col, idx) => (
                                                            <th key={idx} className="px-3 py-2.5 font-semibold border-b border-slate-200/80 min-w-[180px] align-top">
                                                                <div className="flex flex-col gap-2">
                                                                    <span className="uppercase tracking-wider font-bold text-indigo-900/60 truncate" title={col.replace(/_/g, ' ')}>
                                                                        {col.replace(/_/g, ' ')}
                                                                    </span>
                                                                    <div className="relative group/input">
                                                                        <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none transition-colors group-focus-within/input:text-indigo-600">
                                                                            <Filter className="w-3 h-3 text-slate-400 group-focus-within/input:text-indigo-500" />
                                                                        </div>
                                                                        <input 
                                                                            type="text" 
                                                                            className="w-full pl-7 pr-2 py-1.5 text-[12px] font-normal border border-slate-200/50 bg-white hover:bg-slate-50 focus:bg-white rounded-md focus:ring-1 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all placeholder-slate-300 text-slate-700 shadow-sm"
                                                                            placeholder={`Filter ${col.split('_')[0]}...`}
                                                                            value={masterFilters[col] || ''}
                                                                            onChange={(e) => {
                                                                                setMasterFilters(prev => ({ ...prev, [col]: e.target.value }));
                                                                                setMasterPage(1);
                                                                            }}
                                                                        />
                                                                    </div>
                                                                </div>
                                                            </th>
                                                        ))}
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100/80">
                                                    {currentMasterData.map((row, rowIdx) => (
                                                        <tr key={rowIdx} className="hover:bg-indigo-50/30 text-slate-600 transition-colors group">
                                                            {masterColumns.map((col, colIdx) => {
                                                                const val = row[col];
                                                                const displayVal = val === null || val === undefined ? '-' : String(val);
                                                                return (
                                                                    <td key={colIdx} className="px-3 py-2 max-w-[250px] truncate text-[12px] group-hover:text-slate-900" title={displayVal}>
                                                                        {displayVal}
                                                                    </td>
                                                                );
                                                            })}
                                                        </tr>
                                                    ))}
                                                    {currentMasterData.length === 0 && (
                                                        <tr>
                                                            <td colSpan={masterColumns.length || 1} className="py-12 text-center text-slate-500">
                                                                <div className="flex flex-col items-center justify-center gap-2">
                                                                    <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center border border-slate-100">
                                                                        <Search className="w-5 h-5 text-slate-400" />
                                                                    </div>
                                                                    <p className="text-xs font-medium">No records found</p>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>

                                        <div className="flex flex-col sm:flex-row items-center justify-between p-3 border-t border-slate-100 bg-slate-50/50 text-xs text-slate-600 shrink-0">
                                            <div className="flex items-center gap-3">
                                                <span className="font-medium text-slate-500">Rows per page</span>
                                                <select 
                                                    className="border-slate-200/80 rounded-md text-xs bg-white focus:ring-1 focus:ring-indigo-200 focus:border-indigo-400 py-1 px-2 transition-all shadow-sm cursor-pointer"
                                                    value={masterRowsPerPage}
                                                    onChange={(e) => {
                                                        setMasterRowsPerPage(e.target.value === 'all' ? 'all' : Number(e.target.value));
                                                        setMasterPage(1);
                                                    }}
                                                >
                                                    <option value={20}>20</option>
                                                    <option value={50}>50</option>
                                                    <option value={100}>100</option>
                                                    <option value="all">All data</option>
                                                </select>
                                            </div>
                                            
                                            {masterRowsPerPage !== 'all' && totalMasterPages > 0 && (
                                                <div className="flex items-center gap-4">
                                                    <div className="text-slate-500 font-medium">
                                                        Page <span className="font-bold text-slate-700">{masterPage}</span> of <span className="font-bold text-slate-700">{totalMasterPages}</span>
                                                    </div>
                                                    <div className="flex gap-1 bg-white p-0.5 rounded-md border border-slate-200 shadow-sm">
                                                        <button 
                                                            onClick={() => setMasterPage(p => Math.max(1, p - 1))}
                                                            disabled={masterPage === 1}
                                                            className="p-1 rounded bg-white text-slate-600 hover:bg-slate-50 hover:text-indigo-600 disabled:opacity-30 disabled:hover:bg-white disabled:hover:text-slate-600 transition-all cursor-pointer disabled:cursor-not-allowed"
                                                        >
                                                            <ChevronLeft className="w-4 h-4" />
                                                        </button>
                                                        <button 
                                                            onClick={() => setMasterPage(p => Math.min(totalMasterPages, p + 1))}
                                                            disabled={masterPage === totalMasterPages}
                                                            className="p-1 rounded bg-white text-slate-600 hover:bg-slate-50 hover:text-indigo-600 disabled:opacity-30 disabled:hover:bg-white disabled:hover:text-slate-600 transition-all cursor-pointer disabled:cursor-not-allowed"
                                                        >
                                                            <ChevronRight className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    )}
                </motion.div>
            </AnimatePresence>
        </div>
    );
}
