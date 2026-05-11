import { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import type { DropResult } from '@hello-pangea/dnd';
import { User, Calendar, GripVertical, Trash2, Edit2, MoreVertical, Plus } from 'lucide-react';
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
    requirement: string;
}

interface ScheduledTask {
    assignment_id: number;
    task_id: number;
    task_title: string;
    feature_name: string;
    product_name: string;
    story_points: number;
    task_type: string;
    task_status: string;
    assigned_to: number | null;
    requirement: string;
    assigned_date: string;
}

const MAX_CAPACITY = 8;

const TaskAssign = () => {
    const [users, setUsers] = useState<UserType[]>([]);
    const [selectedUser, setSelectedUser] = useState<number | null>(null);
    const [startDate, setStartDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
    const [availableTasks, setAvailableTasks] = useState<Task[]>([]);
    const [scheduledTasks, setScheduledTasks] = useState<ScheduledTask[]>([]);

    // Modal & Action state
    const [editingTask, setEditingTask] = useState<Task | null>(null);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState<'view' | 'edit'>('view');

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
        if (!selectedUser) return;
        try {
            const res = await api.get(`/assignments/tasks?userId=${selectedUser}`);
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
                product_name: a.product_name || '',
                story_points: a.hours || a.task_story_points || 0,
                task_type: a.task_type || 'dev',
                task_status: a.task_status || 'todo',
                assigned_to: a.assigned_to || null,
                requirement: a.requirement || '',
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
                task_status: task.status,
                assigned_to: selectedUser,
                requirement: task.requirement || '',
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
                fetchAvailableTasks();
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

    // Remove a task from a date column (Unschedule)
    const handleRemoveTask = async (assignmentId: number) => {
        if (!confirm('Are you sure you want to remove this task from the schedule?')) return;
        setScheduledTasks(prev => prev.filter(s => s.assignment_id !== assignmentId));
        try {
            await api.delete(`/assignments/${assignmentId}`);
            fetchScheduledTasks();
            fetchAvailableTasks();
        } catch (err) {
            console.error('Error removing task:', err);
            fetchScheduledTasks();
            fetchAvailableTasks();
        }
    };

    // Permanently Delete a Task
    const handleDeleteTask = async (taskId: number) => {
        if (!confirm('Are you sure you want to PERMANENTLY delete this task? This cannot be undone.')) return;
        try {
            await api.delete(`/tasks/${taskId}`);
            fetchAvailableTasks();
            fetchScheduledTasks();
        } catch (err) {
            console.error('Error deleting task:', err);
            alert('Failed to delete task');
        }
    };

    // Update Task Details
    const handleUpdateTask = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingTask) return;
        try {
            await api.put(`/tasks/${editingTask.id}`, {
                title: editingTask.title,
                story_points: editingTask.story_points,
                task_type: editingTask.task_type,
                assigned_to: editingTask.assigned_to,
                status: editingTask.status,
                requirement: editingTask.requirement
            });
            setIsEditModalOpen(false);
            setEditingTask(null);
            fetchAvailableTasks();
            fetchScheduledTasks();
        } catch (err: any) {
            console.error('Error updating task:', err);
            const msg = err.response?.data?.message || 'Failed to update task';
            alert(msg);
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
                                                        onClick={(e) => {
                                                            // Avoid triggering if clicking on buttons
                                                            if ((e.target as HTMLElement).closest('button')) return;
                                                            setEditingTask(task);
                                                            setModalMode('view');
                                                            setIsEditModalOpen(true);
                                                        }}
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
                                                            <div className="flex flex-col gap-1 ml-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                <button
                                                                    onClick={() => {
                                                                        setEditingTask({
                                                                            ...task,
                                                                            status: task.status // redundant but explicit
                                                                        });
                                                                        setModalMode('edit');
                                                                        setIsEditModalOpen(true);
                                                                    }}
                                                                    className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-primary transition-colors"
                                                                >
                                                                    <Edit2 size={12} />
                                                                </button>
                                                                <button
                                                                    onClick={() => handleDeleteTask(task.id)}
                                                                    className="p-1 hover:bg-red-50 rounded text-gray-400 hover:text-red-500 transition-colors"
                                                                >
                                                                    <Trash2 size={12} />
                                                                </button>
                                                            </div>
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
                                                                onClick={(e) => {
                                                                    if ((e.target as HTMLElement).closest('button')) return;
                                                                    setEditingTask({
                                                                        id: st.task_id,
                                                                        title: st.task_title,
                                                                        story_points: st.story_points,
                                                                        task_type: st.task_type,
                                                                        feature_name: st.feature_name,
                                                                        product_name: st.product_name,
                                                                        status: st.task_status,
                                                                        assigned_to: st.assigned_to,
                                                                        requirement: st.requirement
                                                                    });
                                                                    setModalMode('view');
                                                                    setIsEditModalOpen(true);
                                                                }}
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
                                                                        <div className="flex flex-col gap-0.5 opacity-0 group-hover/card:opacity-100 transition-opacity">
                                                                            <button
                                                                                onClick={() => {
                                                                                    setEditingTask({
                                                                                        id: st.task_id,
                                                                                        title: st.task_title,
                                                                                        story_points: st.story_points,
                                                                                        task_type: st.task_type,
                                                                                        feature_name: st.feature_name,
                                                                                        product_name: st.product_name,
                                                                                        status: st.task_status,
                                                                                        assigned_to: st.assigned_to,
                                                                                        requirement: st.requirement
                                                                                    });
                                                                                    setModalMode('edit');
                                                                                    setIsEditModalOpen(true);
                                                                                }}
                                                                                className="p-1 text-gray-300 hover:text-primary hover:bg-indigo-50 rounded transition-colors"
                                                                                title="Edit task"
                                                                            >
                                                                                <Edit2 size={11} />
                                                                            </button>
                                                                            <button
                                                                                onClick={() => handleRemoveTask(st.assignment_id)}
                                                                                className="p-1 text-gray-300 hover:text-amber-500 hover:bg-amber-50 rounded transition-colors"
                                                                                title="Remove from schedule"
                                                                            >
                                                                                <Trash2 size={11} />
                                                                            </button>
                                                                            <button
                                                                                onClick={() => handleDeleteTask(st.task_id)}
                                                                                className="p-1 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                                                                                title="Permanently delete task"
                                                                            >
                                                                                <MoreVertical size={11} />
                                                                            </button>
                                                                        </div>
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

            {/* Edit Task Modal */}
            {isEditModalOpen && editingTask && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
                        {modalMode === 'view' ? (
                            <>
                                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                                    <h2 className="text-xl font-bold text-gray-800">Task Details</h2>
                                    <button
                                        onClick={() => setIsEditModalOpen(false)}
                                        className="text-gray-400 hover:text-gray-600 transition-colors p-1"
                                    >
                                        <Plus className="rotate-45" size={24} />
                                    </button>
                                </div>
                                <div className="p-8 space-y-6">
                                    <div>
                                        <label className="block text-[10px] font-bold text-indigo-500 uppercase tracking-[0.2em] mb-2">Product & Feature</label>
                                        <p className="text-sm font-medium text-gray-500">{editingTask.product_name} <span className="mx-2 text-gray-300">/</span> {editingTask.feature_name}</p>
                                    </div>

                                    <div>
                                        <label className="block text-[10px] font-bold text-indigo-500 uppercase tracking-[0.2em] mb-2">Task Title</label>
                                        <h3 className="text-lg font-bold text-gray-900 leading-tight">{editingTask.title}</h3>
                                    </div>

                                    <div className="grid grid-cols-2 gap-6">
                                        <div>
                                            <label className="block text-[10px] font-bold text-indigo-500 uppercase tracking-[0.2em] mb-2">Type</label>
                                            <span className={clsx(
                                                "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize",
                                                editingTask.task_type === 'bug' ? "bg-red-100 text-red-700" :
                                                    editingTask.task_type === 'dev' ? "bg-blue-100 text-blue-700" :
                                                        "bg-gray-100 text-gray-700"
                                            )}>
                                                {editingTask.task_type}
                                            </span>
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-bold text-indigo-500 uppercase tracking-[0.2em] mb-2">Weight</label>
                                            <p className="text-sm font-bold text-gray-900">{editingTask.story_points} Story Points</p>
                                        </div>
                                    </div>

                                    <div className="pt-2">
                                        <label className="block text-[10px] font-bold text-indigo-500 uppercase tracking-[0.2em] mb-2">Requirement Details</label>
                                        <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                                            <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">
                                                {editingTask.requirement || <span className="italic text-gray-400">No additional description provided.</span>}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex pt-4">
                                        <button
                                            onClick={() => setIsEditModalOpen(false)}
                                            className="flex-1 px-4 py-3 bg-gray-900 text-white rounded-xl font-bold text-sm hover:bg-black shadow-lg shadow-gray-200 transition-all uppercase tracking-widest"
                                        >
                                            Close Details
                                        </button>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-indigo-50/30">
                                    <h2 className="text-xl font-bold text-gray-800">Edit Task</h2>
                                    <button
                                        onClick={() => setIsEditModalOpen(false)}
                                        className="text-gray-400 hover:text-gray-600 transition-colors p-1"
                                    >
                                        <Plus className="rotate-45" size={24} />
                                    </button>
                                </div>
                                <form onSubmit={handleUpdateTask} className="p-6 space-y-5">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Task Title</label>
                                        <input
                                            type="text"
                                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                            value={editingTask.title}
                                            onChange={e => setEditingTask({ ...editingTask, title: e.target.value })}
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Description / Requirement</label>
                                        <textarea
                                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all min-h-[120px] resize-none"
                                            value={editingTask.requirement}
                                            onChange={e => setEditingTask({ ...editingTask, requirement: e.target.value })}
                                            placeholder="Add task details here..."
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Type</label>
                                            <select
                                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                                value={editingTask.task_type}
                                                onChange={e => setEditingTask({ ...editingTask, task_type: e.target.value })}
                                            >
                                                <option value="dev">Dev</option>
                                                <option value="bug">Bug</option>
                                                <option value="design">Design</option>
                                                <option value="requirement">Requirement</option>
                                                <option value="change">Change</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Story Points</label>
                                            <select
                                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                                value={editingTask.story_points}
                                                onChange={e => setEditingTask({ ...editingTask, story_points: parseInt(e.target.value) })}
                                            >
                                                {[1, 2, 3, 5, 8, 13].map(sp => (
                                                    <option key={sp} value={sp}>{sp} SP</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <div className="flex gap-3 pt-2">
                                        <button
                                            type="button"
                                            onClick={() => setIsEditModalOpen(false)}
                                            className="flex-1 px-4 py-3 border border-gray-200 text-gray-600 rounded-xl font-semibold text-sm hover:bg-gray-50 transition-colors"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            className="flex-1 px-4 py-3 bg-primary text-white rounded-xl font-semibold text-sm hover:bg-secondary shadow-lg shadow-primary/20 transition-all"
                                        >
                                            Save Changes
                                        </button>
                                    </div>
                                </form>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default TaskAssign;
