import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { format, parse, getDaysInMonth, isWeekend, isToday } from 'date-fns';
import { Calendar, ChevronLeft, ChevronRight, BarChart3, TrendingUp, CheckCircle, Clock, Users as UsersIcon } from 'lucide-react';
import clsx from 'clsx';

const Reports = () => {
    const { user } = useAuth();
    const isArchitectOrLead = user?.role === 'architect' || user?.role === 'lead';

    // Current month in yyyy-MM format
    const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));
    const [selectedUserId, setSelectedUserId] = useState('');
    const [expandedDate, setExpandedDate] = useState<string | null>(null);

    // Fetch users for filter
    const { data: users } = useQuery({
        queryKey: ['users'],
        queryFn: async () => {
            const res = await axios.get('/users');
            return res.data;
        },
        enabled: isArchitectOrLead
    });

    // Fetch daily report
    const { data: dailyReport, isLoading: isLoadingDaily } = useQuery({
        queryKey: ['daily-report', selectedMonth, selectedUserId],
        queryFn: async () => {
            let url = `/reports/daily?month=${selectedMonth}`;
            if (selectedUserId) url += `&userId=${selectedUserId}`;
            else if (!isArchitectOrLead) url += `&userId=${user?.id}`;
            const res = await axios.get(url);
            return res.data;
        }
    });

    // Fetch monthly summary
    const { data: summary, isLoading: isLoadingSummary } = useQuery({
        queryKey: ['monthly-summary', selectedMonth, selectedUserId],
        queryFn: async () => {
            let url = `/reports/summary?month=${selectedMonth}`;
            if (selectedUserId) url += `&userId=${selectedUserId}`;
            else if (!isArchitectOrLead) url += `&userId=${user?.id}`;
            const res = await axios.get(url);
            return res.data;
        }
    });

    // Fetch task details for expanded date
    const { data: taskDetails } = useQuery({
        queryKey: ['daily-tasks', expandedDate, selectedUserId],
        queryFn: async () => {
            let url = `/reports/tasks?date=${expandedDate}`;
            if (selectedUserId) url += `&userId=${selectedUserId}`;
            else if (!isArchitectOrLead) url += `&userId=${user?.id}`;
            const res = await axios.get(url);
            return res.data;
        },
        enabled: !!expandedDate
    });

    // Month navigation
    const goToPrevMonth = () => {
        const d = parse(selectedMonth + '-01', 'yyyy-MM-dd', new Date());
        d.setMonth(d.getMonth() - 1);
        setSelectedMonth(format(d, 'yyyy-MM'));
        setExpandedDate(null);
    };

    const goToNextMonth = () => {
        const d = parse(selectedMonth + '-01', 'yyyy-MM-dd', new Date());
        d.setMonth(d.getMonth() + 1);
        setSelectedMonth(format(d, 'yyyy-MM'));
        setExpandedDate(null);
    };

    const goToCurrentMonth = () => {
        setSelectedMonth(format(new Date(), 'yyyy-MM'));
        setExpandedDate(null);
    };

    // Build daily data map
    const dailyDataMap = useMemo(() => {
        const map: Record<string, any> = {};
        if (dailyReport) {
            dailyReport.forEach((row: any) => {
                const dateStr = typeof row.assigned_date === 'string'
                    ? row.assigned_date.split('T')[0]
                    : format(new Date(row.assigned_date), 'yyyy-MM-dd');
                map[dateStr] = row;
            });
        }
        return map;
    }, [dailyReport]);

    // Compute max SP for the bar chart scaling
    const maxSP = useMemo(() => {
        if (!dailyReport || dailyReport.length === 0) return 8;
        return Math.max(...dailyReport.map((r: any) => Number(r.total_story_points) || 0), 8);
    }, [dailyReport]);

    // Total SP for the month (only completed)
    const totalSP = Number(summary?.total_story_points) || 0;
    const totalTasks = Number(summary?.total_tasks) || 0;
    const workingDays = Number(summary?.working_days) || 0;
    const avgSPPerDay = workingDays > 0 ? (totalSP / workingDays).toFixed(1) : '0';

    // Get all days in the month
    const [yearNum, monthNum] = selectedMonth.split('-').map(Number);
    const daysInMonth = getDaysInMonth(new Date(yearNum, monthNum - 1));
    const monthLabel = format(parse(selectedMonth + '-01', 'yyyy-MM-dd', new Date()), 'MMMM yyyy');

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'todo': return 'bg-gray-100 text-gray-700';
            case 'in_dev': return 'bg-indigo-100 text-indigo-700';
            case 'testing': return 'bg-blue-100 text-blue-700';
            case 'demo': return 'bg-amber-100 text-amber-700';
            case 'completed': return 'bg-green-100 text-green-700';
            default: return 'bg-gray-100 text-gray-600';
        }
    };

    const getTaskTypeColor = (type: string) => {
        switch (type) {
            case 'dev': return 'bg-indigo-500';
            case 'bug': return 'bg-red-500';
            case 'design': return 'bg-pink-500';
            case 'requirement': return 'bg-amber-500';
            case 'change': return 'bg-teal-500';
            default: return 'bg-gray-500';
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">Reports</h1>
                    <p className="text-sm text-gray-500 mt-1">Completed tasks & story points report</p>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
                <div className="flex flex-wrap items-center gap-4">
                    {/* Employee Filter */}
                    {isArchitectOrLead && (
                        <div className="flex items-center gap-2">
                            <UsersIcon size={16} className="text-gray-400" />
                            <select
                                value={selectedUserId}
                                onChange={e => { setSelectedUserId(e.target.value); setExpandedDate(null); }}
                                className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                            >
                                <option value="">All Employees</option>
                                {users?.map((u: any) => (
                                    <option key={u.id} value={u.id}>{u.name}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    {/* Month Navigation */}
                    <div className="flex items-center gap-2">
                        <Calendar size={16} className="text-accent" />
                        <button
                            onClick={goToPrevMonth}
                            className="p-1.5 hover:bg-gray-100 rounded-md transition-all text-gray-500"
                        >
                            <ChevronLeft size={16} />
                        </button>
                        <input
                            type="month"
                            value={selectedMonth}
                            onChange={e => { setSelectedMonth(e.target.value); setExpandedDate(null); }}
                            className="font-semibold text-gray-800 bg-transparent border border-gray-300 rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer text-sm"
                        />
                        <button
                            onClick={goToNextMonth}
                            className="p-1.5 hover:bg-gray-100 rounded-md transition-all text-gray-500"
                        >
                            <ChevronRight size={16} />
                        </button>
                        <button
                            onClick={goToCurrentMonth}
                            className={clsx(
                                "px-3 py-1.5 text-xs font-semibold rounded-lg transition-all",
                                selectedMonth === format(new Date(), 'yyyy-MM')
                                    ? "bg-accent text-white"
                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                            )}
                        >
                            This Month
                        </button>
                    </div>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-4 text-white shadow-lg">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-blue-100 uppercase tracking-wider">Completed SP</span>
                        <TrendingUp size={18} className="text-blue-200" />
                    </div>
                    <p className="text-3xl font-bold">{isLoadingSummary ? '...' : totalSP}</p>
                    <p className="text-xs text-blue-200 mt-1">{monthLabel}</p>
                </div>
                <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl p-4 text-white shadow-lg">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-emerald-100 uppercase tracking-wider">Completed Tasks</span>
                        <CheckCircle size={18} className="text-emerald-200" />
                    </div>
                    <p className="text-3xl font-bold">{isLoadingSummary ? '...' : totalTasks}</p>
                    <p className="text-xs text-emerald-200 mt-1">{monthLabel}</p>
                </div>
                <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl p-4 text-white shadow-lg">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-amber-100 uppercase tracking-wider">Working Days</span>
                        <Clock size={18} className="text-amber-200" />
                    </div>
                    <p className="text-3xl font-bold">{isLoadingSummary ? '...' : workingDays}</p>
                    <p className="text-xs text-amber-200 mt-1">days with tasks</p>
                </div>
                <div className="bg-gradient-to-br from-rose-500 to-rose-600 rounded-xl p-4 text-white shadow-lg">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-rose-100 uppercase tracking-wider">Avg SP/Day</span>
                        <TrendingUp size={18} className="text-rose-200" />
                    </div>
                    <p className="text-3xl font-bold">{isLoadingSummary ? '...' : avgSPPerDay}</p>
                    <p className="text-xs text-rose-200 mt-1">per working day</p>
                </div>
            </div>

            {/* Daily Breakdown Chart */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h2 className="text-lg font-bold text-gray-800 mb-1 flex items-center gap-2">
                    <BarChart3 size={20} className="text-accent" />
                    Daily Completed Story Points — {monthLabel}
                </h2>
                <p className="text-xs text-gray-400 mb-6">Click on a bar to see completed tasks for that day</p>

                {isLoadingDaily ? (
                    <div className="flex items-center justify-center h-48">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent"></div>
                    </div>
                ) : (
                    <div className="space-y-0">
                        {/* Bar Chart */}
                        <div className="flex items-end gap-[3px] h-48 px-2">
                            {Array.from({ length: daysInMonth }, (_, i) => {
                                const day = i + 1;
                                const dateStr = `${selectedMonth}-${String(day).padStart(2, '0')}`;
                                const data = dailyDataMap[dateStr];
                                const sp = Number(data?.total_story_points) || 0;
                                const barHeight = sp > 0 ? Math.max((sp / maxSP) * 100, 8) : 0;
                                const dateObj = new Date(yearNum, monthNum - 1, day);
                                const isWkend = isWeekend(dateObj);
                                const isTodayDate = isToday(dateObj);
                                const isExpanded = expandedDate === dateStr;

                                return (
                                    <div
                                        key={day}
                                        className="flex flex-col items-center flex-1 group cursor-pointer"
                                        onClick={() => setExpandedDate(isExpanded ? null : dateStr)}
                                    >
                                        {/* SP label on hover */}
                                        <div className={clsx(
                                            "text-[10px] font-bold mb-1 transition-opacity",
                                            sp > 0 ? "text-gray-700" : "text-transparent"
                                        )}>
                                            {sp}
                                        </div>
                                        {/* Bar */}
                                        <div
                                            className={clsx(
                                                "w-full rounded-t-sm transition-all duration-300",
                                                isExpanded ? "ring-2 ring-accent ring-offset-1" : "",
                                                sp > 0
                                                    ? isWkend ? "bg-orange-400 hover:bg-orange-500" : "bg-accent hover:bg-indigo-600"
                                                    : isWkend ? "bg-orange-100" : "bg-gray-100",
                                                sp === 0 ? "min-h-[4px]" : ""
                                            )}
                                            style={{ height: sp > 0 ? `${barHeight}%` : '4px' }}
                                        />
                                        {/* Day label */}
                                        <div className={clsx(
                                            "text-[9px] mt-1 font-medium",
                                            isTodayDate ? "text-accent font-bold" : isWkend ? "text-orange-400" : "text-gray-400"
                                        )}>
                                            {day}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Date table below */}
                        <div className="mt-6 overflow-hidden rounded-lg border border-gray-200">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="bg-gray-50">
                                        <th className="text-left px-4 py-2.5 font-semibold text-gray-600 text-xs uppercase tracking-wider">Date</th>
                                        <th className="text-left px-4 py-2.5 font-semibold text-gray-600 text-xs uppercase tracking-wider">Day</th>
                                        <th className="text-center px-4 py-2.5 font-semibold text-gray-600 text-xs uppercase tracking-wider">Completed Tasks</th>
                                        <th className="text-center px-4 py-2.5 font-semibold text-gray-600 text-xs uppercase tracking-wider">Completed SP</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {Array.from({ length: daysInMonth }, (_, i) => {
                                        const day = i + 1;
                                        const dateStr = `${selectedMonth}-${String(day).padStart(2, '0')}`;
                                        const dateObj = new Date(yearNum, monthNum - 1, day);
                                        const isWkend = isWeekend(dateObj);
                                        const isTodayDate = isToday(dateObj);
                                        const data = dailyDataMap[dateStr];
                                        const sp = Number(data?.total_story_points) || 0;
                                        const taskCount = Number(data?.task_count) || 0;
                                        const isExpanded = expandedDate === dateStr;

                                        if (taskCount === 0 && !isTodayDate) return null; // Hide empty non-today rows

                                        return (
                                            <>
                                                <tr
                                                    key={dateStr}
                                                    onClick={() => setExpandedDate(isExpanded ? null : dateStr)}
                                                    className={clsx(
                                                        "cursor-pointer transition-colors border-t border-gray-100",
                                                        isExpanded ? "bg-accent/5" : "hover:bg-gray-50",
                                                        isTodayDate ? "bg-blue-50/50" : "",
                                                        isWkend ? "bg-orange-50/30" : ""
                                                    )}
                                                >
                                                    <td className="px-4 py-2.5">
                                                        <span className={clsx(
                                                            "font-semibold",
                                                            isTodayDate ? "text-accent" : "text-gray-800"
                                                        )}>
                                                            {format(dateObj, 'MMM dd')}
                                                            {isTodayDate && (
                                                                <span className="ml-1.5 text-[10px] bg-accent text-white px-1.5 py-0.5 rounded-full font-bold">TODAY</span>
                                                            )}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-2.5 text-gray-500 text-xs">{format(dateObj, 'EEEE')}</td>
                                                    <td className="px-4 py-2.5 text-center">
                                                        <span className={clsx(
                                                            "inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold",
                                                            taskCount > 0 ? "bg-accent/10 text-accent" : "text-gray-300"
                                                        )}>
                                                            {taskCount}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-2.5 text-center">
                                                        <span className={clsx(
                                                            "font-bold text-sm",
                                                            sp > 0 ? "text-accent" : "text-gray-300"
                                                        )}>
                                                            {sp} SP
                                                        </span>
                                                    </td>
                                                </tr>
                                                {/* Expanded task details */}
                                                {isExpanded && taskDetails && (
                                                    <tr key={`${dateStr}-details`}>
                                                        <td colSpan={4} className="px-4 py-3 bg-gray-50/80">
                                                            <div className="space-y-2">
                                                                {taskDetails.length === 0 ? (
                                                                    <p className="text-sm text-gray-400 italic">No tasks assigned for this date</p>
                                                                ) : (
                                                                    taskDetails.map((task: any) => (
                                                                        <div key={task.task_id} className="flex items-center justify-between bg-white rounded-lg px-4 py-2.5 shadow-sm border border-gray-100">
                                                                            <div className="flex items-center gap-3">
                                                                                <div className={clsx("w-1.5 h-8 rounded-full", getTaskTypeColor(task.task_type))} />
                                                                                <div>
                                                                                    <p className="font-semibold text-gray-800 text-sm">{task.title}</p>
                                                                                    <p className="text-xs text-gray-400">
                                                                                        {task.product_name} &gt; {task.feature_name}
                                                                                        {task.assignee_name && <span className="ml-2 text-gray-500">• {task.assignee_name}</span>}
                                                                                    </p>
                                                                                </div>
                                                                            </div>
                                                                            <div className="flex items-center gap-3">
                                                                                <span className={clsx("text-[10px] uppercase font-bold px-2 py-0.5 rounded-full", getStatusColor(task.status))}>
                                                                                    {task.status?.replace('_', ' ')}
                                                                                </span>
                                                                                <span className="text-xs font-bold text-accent">{task.story_points || 0} SP</span>
                                                                            </div>
                                                                        </div>
                                                                    ))
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )}
                                            </>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Reports;
