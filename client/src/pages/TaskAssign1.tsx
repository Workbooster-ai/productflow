import { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import type { DropResult } from '@hello-pangea/dnd';
import { User, Calendar, GripVertical, Trash2 } from 'lucide-react';
import { format, addDays } from 'date-fns';
import clsx from 'clsx';

interface UserType {
    id: number;
    name: string;
    role: string;
}

interface Task {
    id: number;
    title: string;
    feature_name: string;
    product_name: string;
    status: string;
    story_points: number;
    task_type: string;
    assigned_to: number | null;
}

interface ScheduledTask {
    assignment_id: number;
    task_id: number;
    task_title: string;
    feature_name: string;
    product_name: string;
    story_points: number;
    task_type: string;
    assigned_date: string;
}

const MAX_CAPACITY = 8;

const TaskAssign = () => {
    const [users, setUsers] = useState<UserType[]>([]);
    const [selectedUser, setSelectedUser] = useState<number | null>(null);
    const [startDate, setStartDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
    const [availableTasks, setAvailableTasks] = useState<Task[]>([]);
    const [scheduledTasks, setScheduledTasks] = useState<ScheduledTask[]>([]);

    // Generate 6 days from startDate
    const getDateColumns = useCallback(() => {
        return [...Array(6)].map((_, i) => addDays(new Date(startDate + 'T00:00:00'), i));
    }, [startDate]);

    const dateColumns = getDateColumns();

    useEffect(() => {
        fetchUsers();
    }, []);

    useEffect(() => {
        fetchAvailableTasks();
    }, [selectedUser]);

    useEffect(() => {
        if (selectedUser) {
            fetchScheduledTasks();
        }
    }, [selectedUser, startDate]);

    const fetchUsers = async () => {
        try {
            const res = await api.get('/users');
            setUsers(res.data);
            if (res.data.length > 0) {
                setSelectedUser(res.data[0].id);
            }
        } catch (err) {
            console.error('Error fetching users:', err);
        }
    };

    const fetchAvailableTasks = async () => {
        try {
            const res = await api.get('/assignments/tasks');
            setAvailableTasks(res.data);
        } catch (err) {
            console.error('Error fetching tasks:', err);
        }
    };

    const fetchScheduledTasks = async () => {
        try {
            const cols = getDateColumns();
            const sd = format(cols[0], 'yyyy-MM-dd');
            const ed = format(cols[5], 'yyyy-MM-dd');
            const res = await api.get(`/assignments?userId=${selectedUser}&startDate=${sd}&endDate=${ed}`);

            const mapped: ScheduledTask[] = res.data.map((a: any) => ({
                assignment_id: a.id,
                task_id: a.task_id,
                task_title: a.task_title,
                feature_name: a.feature_name || '',
                product_name: '',
                story_points: a.hours || 0,
                task_type: '',
                assigned_date: typeof a.assigned_date === 'string' ? a.assigned_date.split('T')[0] : format(new Date(a.assigned_date), 'yyyy-MM-dd'),
            }));
            setScheduledTasks(mapped);
        } catch (err) {
            console.error('Error fetching scheduled tasks:', err);
        }
    };

    // Get tasks scheduled for a specific date
    const getTasksForDate = (date: Date): ScheduledTask[] => {
        const dateStr = format(date, 'yyyy-MM-dd');
        return scheduledTasks.filter(st => st.assigned_date === dateStr);
    };

    // Get used capacity for a date
    const getUsedCapacity = (date: Date): number => {
        return getTasksForDate(date).reduce((sum, st) => sum + st.story_points, 0);
    };

    // Get unassigned tasks (tasks not already scheduled in the visible date range)
    const getUnassignedTasks = (): Task[] => {
        const scheduledTaskIds = new Set(scheduledTasks.map(st => st.task_id));
        return availableTasks.filter(t => !scheduledTaskIds.has(t.id));
    };

    // Handle drag end
    const handleDragEnd = async (result: DropResult) => {
        const { source, destination, draggableId } = result;

        if (!destination) return;
        if (source.droppableId === destination.droppableId) return;

        const isFromUnassigned = source.droppableId === 'unassigned';
        const isFromDate = source.droppableId.startsWith('date-');
        const isToDate = destination.droppableId.startsWith('date-');

        if (!isToDate) return; // can only drop into date columns

        const dateIndex = parseInt(destination.droppableId.replace('date-', ''));
        const targetDate = dateColumns[dateIndex];

        // Case 1: Unassigned → Date column
        if (isFromUnassigned) {
            const taskId = parseInt(draggableId.replace('task-', ''));
            const task = availableTasks.find(t => t.id === taskId);
            if (!task) return;

            const sp = task.story_points || 1;
            const used = getUsedCapacity(targetDate);

            if (used + sp > MAX_CAPACITY) {
                alert(`Cannot add this task. Day capacity would exceed ${MAX_CAPACITY} SP.\nCurrently used: ${used} SP, Task: ${sp} SP.`);
                return;
            }

            const tempId = -Date.now();
            const newScheduled: ScheduledTask = {
                assignment_id: tempId,
                task_id: task.id,
                task_title: task.title,
                feature_name: task.feature_name,
                product_name: task.product_name,
                story_points: sp,
                task_type: task.task_type,
                assigned_date: format(targetDate, 'yyyy-MM-dd'),
            };
            setScheduledTasks(prev => [...prev, newScheduled]);

            try {
                await api.post('/assignments', {
                    task_id: taskId,
                    user_id: selectedUser,
                    assigned_date: format(targetDate, 'yyyy-MM-dd'),
                    hours: sp,
                });
                fetchScheduledTasks();
            } catch (err) {
                console.error('Error scheduling task:', err);
                setScheduledTasks(prev => prev.filter(s => s.assignment_id !== tempId));
                alert('Failed to schedule task. Please try again.');
            }
        }

        // Case 2: Date column → Date column (move to different day)
        if (isFromDate) {
            const assignmentId = parseInt(draggableId.replace('scheduled-', ''));
            const existing = scheduledTasks.find(s => s.assignment_id === assignmentId);
            if (!existing) return;

            const sp = existing.story_points || 1;
            const used = getUsedCapacity(targetDate);

            if (used + sp > MAX_CAPACITY) {
                alert(`Cannot move this task. Day capacity would exceed ${MAX_CAPACITY} SP.\nCurrently used: ${used} SP, Task: ${sp} SP.`);
                return;
            }

            // Optimistic: update the date in state
            setScheduledTasks(prev => prev.map(s =>
                s.assignment_id === assignmentId
                    ? { ...s, assigned_date: format(targetDate, 'yyyy-MM-dd') }
                    : s
            ));

            try {
                // Delete old assignment and create new one on the target date
                await api.delete(`/assignments/${assignmentId}`);
                await api.post('/assignments', {
                    task_id: existing.task_id,
                    user_id: selectedUser,
                    assigned_date: format(targetDate, 'yyyy-MM-dd'),
                    hours: sp,
                });
                fetchScheduledTasks();
            } catch (err) {
                console.error('Error moving task:', err);
                fetchScheduledTasks(); // revert by refetching
                alert('Failed to move task. Please try again.');
            }
        }
    };

    // Remove a task from a date column
    const handleRemoveTask = async (assignmentId: number) => {
        setScheduledTasks(prev => prev.filter(s => s.assignment_id !== assignmentId));
        try {
            await api.delete(`/assignments/${assignmentId}`);
            fetchScheduledTasks();
        } catch (err) {
            console.error('Error removing task:', err);
            fetchScheduledTasks();
        }
    };

    const getCapacityColor = (used: number): string => {
        const ratio = used / MAX_CAPACITY;
        if (ratio >= 1) return 'bg-red-500';
        if (ratio >= 0.75) return 'bg-amber-500';
        if (ratio >= 0.5) return 'bg-blue-500';
        return 'bg-emerald-500';
    };

    const unassignedTasks = getUnassignedTasks();

    return (
        <div className="space-y-5">
            {/* Top Controls */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
                <div className="flex flex-wrap items-center gap-6">
                    {/* Resource Dropdown */}
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-indigo-50 rounded-xl">
                            <User className="text-primary" size={20} />
                        </div>
                        <div>
                            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">Resource</label>
                            <select
                                className="font-semibold text-gray-800 bg-transparent border-none focus:ring-0 cursor-pointer text-sm p-0 -ml-1"
                                value={selectedUser || ''}
                                onChange={(e) => setSelectedUser(Number(e.target.value))}
                            >
                                {users.map(u => (
                                    <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="w-px h-10 bg-gray-200" />

                    {/* Start Date Picker */}
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-blue-50 rounded-xl">
                            <Calendar className="text-accent" size={20} />
                        </div>
                        <div>
                            <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">Start Date</label>
                            <input
                                type="date"
                                className="font-semibold text-gray-800 bg-transparent border-none focus:ring-0 cursor-pointer text-sm p-0"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="w-px h-10 bg-gray-200" />

                    {/* Date Range Display */}
                    <div className="text-sm text-gray-500">
                        Showing: <span className="font-semibold text-gray-700">{format(dateColumns[0], 'dd MMM')} – {format(dateColumns[5], 'dd MMM yyyy')}</span>
                    </div>
                </div>
            </div>

            {/* Main Content: Left Panel + Right Columns */}
            <DragDropContext onDragEnd={handleDragEnd}>
                <div className="flex gap-5" style={{ minHeight: '500px' }}>

                    {/* Left Panel: Unassigned Tasks */}
                    <div className="w-72 flex-shrink-0 flex flex-col bg-white rounded-2xl shadow-sm border border-gray-100">
                        <div className="p-4 border-b border-gray-100 bg-gray-50/70 rounded-t-2xl">
                            <h3 className="font-bold text-sm text-gray-700">Unassigned Tasks</h3>
                            <p className="text-xs text-gray-400 mt-0.5">{unassignedTasks.length} tasks available</p>
                        </div>

                        <Droppable droppableId="unassigned">
                            {(provided, snapshot) => (
                                <div
                                    ref={provided.innerRef}
                                    {...provided.droppableProps}
                                    className={clsx(
                                        "flex-1 p-3 space-y-2 overflow-y-auto rounded-b-2xl",
                                        snapshot.isDraggingOver ? "bg-indigo-50/30" : ""
                                    )}
                                    style={{ maxHeight: '600px' }}
                                >
                                    {unassignedTasks.length === 0 ? (
                                        <div className="text-center py-10 text-gray-400 text-xs">
                                            No unassigned tasks
                                        </div>
                                    ) : (
                                        unassignedTasks.map((task, index) => (
                                            <Draggable key={task.id} draggableId={`task-${task.id}`} index={index}>
                                                {(provided, snapshot) => (
                                                    <div
                                                        ref={provided.innerRef}
                                                        {...provided.draggableProps}
                                                        {...provided.dragHandleProps}
                                                        className={clsx(
                                                            "bg-white border border-gray-200 rounded-xl p-3 cursor-grab active:cursor-grabbing group",
                                                            snapshot.isDragging
                                                                ? "shadow-xl ring-2 ring-accent/30 rotate-1"
                                                                : "hover:shadow-md hover:border-gray-300"
                                                        )}
                                                    >
                                                        <div className="flex items-start gap-2">
                                                            <GripVertical size={14} className="text-gray-300 mt-0.5 flex-shrink-0" />
                                                            <div className="flex-1 min-w-0">
                                                                <p className="font-semibold text-xs text-gray-800 leading-snug line-clamp-2">{task.title}</p>
                                                                <p className="text-[10px] text-gray-400 mt-1 truncate">{task.product_name} • {task.feature_name}</p>
                                                            </div>
                                                            <span className={clsx(
                                                                "flex-shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded-md",
                                                                task.story_points >= 5 ? "bg-red-100 text-red-700" :
                                                                    task.story_points >= 3 ? "bg-amber-100 text-amber-700" :
                                                                        "bg-emerald-100 text-emerald-700"
                                                            )}>
                                                                {task.story_points || 1} SP
                                                            </span>
                                                        </div>
                                                    </div>
                                                )}
                                            </Draggable>
                                        ))
                                    )}
                                    {provided.placeholder}
                                </div>
                            )}
                        </Droppable>
                    </div>

                    {/* Right Panel: 6 Date Columns */}
                    <div className="flex-1 flex gap-3 overflow-x-auto pb-2">
                        {dateColumns.map((date, colIndex) => {
                            const used = getUsedCapacity(date);
                            const remaining = MAX_CAPACITY - used;
                            const tasksForDay = getTasksForDate(date);
                            const isToday = format(date, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');

                            return (
                                <div
                                    key={colIndex}
                                    className={clsx(
                                        "flex-1 min-w-[180px] flex flex-col bg-white rounded-2xl shadow-sm border",
                                        isToday ? "border-accent/40 ring-1 ring-accent/10" : "border-gray-100"
                                    )}
                                >
                                    {/* Column Header */}
                                    <div className={clsx(
                                        "p-3 border-b rounded-t-2xl",
                                        isToday ? "bg-accent/5 border-accent/20" : "bg-gray-50/70 border-gray-100"
                                    )}>
                                        <div className="flex justify-between items-start mb-2">
                                            <div>
                                                <p className={clsx(
                                                    "text-[10px] font-bold uppercase tracking-widest",
                                                    isToday ? "text-accent" : "text-gray-400"
                                                )}>
                                                    {format(date, 'EEE')}
                                                    {isToday && <span className="ml-1.5 text-[8px] bg-accent text-white px-1.5 py-0.5 rounded-full uppercase">Today</span>}
                                                </p>
                                                <p className="text-sm font-bold text-gray-800 mt-0.5">{format(date, 'dd MMM')}</p>
                                            </div>
                                        </div>

                                        {/* Capacity Bar */}
                                        <div className="space-y-1">
                                            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                                                <div
                                                    className={clsx("h-full rounded-full", getCapacityColor(used))}
                                                    style={{ width: `${Math.min((used / MAX_CAPACITY) * 100, 100)}%` }}
                                                />
                                            </div>
                                            <div className="flex justify-between text-[10px] font-semibold">
                                                <span className="text-gray-500">{used}/{MAX_CAPACITY} SP</span>
                                                <span className={clsx(
                                                    remaining <= 0 ? "text-red-500" :
                                                        remaining <= 2 ? "text-amber-500" : "text-emerald-600"
                                                )}>
                                                    {remaining > 0 ? `${remaining} left` : 'Full'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Droppable Area */}
                                    <Droppable droppableId={`date-${colIndex}`}>
                                        {(provided, snapshot) => (
                                            <div
                                                ref={provided.innerRef}
                                                {...provided.droppableProps}
                                                className={clsx(
                                                    "flex-1 p-2 space-y-2 rounded-b-2xl",
                                                    snapshot.isDraggingOver
                                                        ? (used >= MAX_CAPACITY ? "bg-red-50/50" : "bg-accent/5")
                                                        : ""
                                                )}
                                                style={{ minHeight: '200px' }}
                                            >
                                                {tasksForDay.length === 0 && !snapshot.isDraggingOver && (
                                                    <div className="text-center py-8 text-gray-300 text-[10px] uppercase tracking-widest">
                                                        Drop tasks here
                                                    </div>
                                                )}

                                                {tasksForDay.map((st, idx) => (
                                                    <Draggable key={st.assignment_id} draggableId={`scheduled-${st.assignment_id}`} index={idx}>
                                                        {(provided, snapshot) => (
                                                            <div
                                                                ref={provided.innerRef}
                                                                {...provided.draggableProps}
                                                                {...provided.dragHandleProps}
                                                                className={clsx(
                                                                    "bg-white border border-gray-200 rounded-lg p-2.5 group/card relative cursor-grab active:cursor-grabbing",
                                                                    snapshot.isDragging ? "shadow-xl ring-2 ring-accent/30 rotate-1" : ""
                                                                )}
                                                            >
                                                                <div className="flex items-start justify-between gap-1">
                                                                    <div className="flex-1 min-w-0">
                                                                        <p className="font-semibold text-xs text-gray-800 leading-snug line-clamp-2">
                                                                            {st.task_title}
                                                                        </p>
                                                                    </div>
                                                                    <div className="flex items-center gap-1 flex-shrink-0">
                                                                        <span className="text-[10px] font-bold text-accent bg-accent/10 px-1.5 py-0.5 rounded">
                                                                            {st.story_points} SP
                                                                        </span>
                                                                        <button
                                                                            onClick={() => handleRemoveTask(st.assignment_id)}
                                                                            className="p-1 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded opacity-0 group-hover/card:opacity-100"
                                                                            title="Remove from schedule"
                                                                        >
                                                                            <Trash2 size={12} />
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                                {st.feature_name && (
                                                                    <p className="text-[9px] text-gray-400 mt-1 truncate">{st.feature_name}</p>
                                                                )}
                                                            </div>
                                                        )}
                                                    </Draggable>
                                                ))}

                                                {provided.placeholder}
                                            </div>
                                        )}
                                    </Droppable>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </DragDropContext>
        </div>
    );
};

export default TaskAssign;
