import { useState, useEffect, useCallback } from 'react';
import api from '../api/axios';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import type { DropResult } from '@hello-pangea/dnd';
import { User, Calendar, GripVertical, Trash2, Edit2, MoreVertical, Plus, X, Upload } from 'lucide-react';
import { format, addDays } from 'date-fns';
import clsx from 'clsx';
import { useRef } from 'react';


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
    image_urls?: string[];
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
    image_urls?: string[];
}

const MAX_CAPACITY = 8;

const TaskAssign = () => {
    const [users, setUsers] = useState<UserType[]>([]);
    const [selectedUser, setSelectedUser] = useState<number | null>(null);
    const [startDate, setStartDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
    const [availableTasks, setAvailableTasks] = useState<Task[]>([]);
    const [scheduledTasks, setScheduledTasks] = useState<ScheduledTask[]>([]);

    // Create Task state
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isCreating, setIsCreating] = useState(false);
    const [isUploadingCreate, setIsUploadingCreate] = useState(false);
    const [products, setProducts] = useState<any[]>([]);
    const [features, setFeatures] = useState<any[]>([]);
    const createFileInputRef2 = useRef<HTMLInputElement>(null);
    const [newTask, setNewTask] = useState({
        title: '',
        task_type: 'dev',
        assigned_to: '',
        requirement: '',
        story_points: 1,
        feature_id: '',
        product_id: '',
        status: 'todo',
        image_urls: [] as string[]
    });

    // Modal & Action state
    const [editingTask, setEditingTask] = useState<Task | null>(null);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState<'view' | 'edit'>('view');
    const [lightboxImage, setLightboxImage] = useState<string | null>(null);
    const [isUploadingImage, setIsUploadingImage] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Generate 6 days from startDate
    const getDateColumns = useCallback(() => {
        return [...Array(6)].map((_, i) => addDays(new Date(startDate + 'T00:00:00'), i));
    }, [startDate]);

    const dateColumns = getDateColumns();

    useEffect(() => {
        fetchUsers();
        fetchProducts();
    }, []);

    useEffect(() => {
        fetchAvailableTasks();
    }, [selectedUser]);

    useEffect(() => {
        fetchScheduledTasks();
    }, [selectedUser, startDate]);

    const fetchUsers = async () => {
        try {
            const res = await api.get('/users');
            setUsers(res.data);
        } catch (err) {
            console.error('Error fetching users:', err);
        }
    };

    const fetchProducts = async () => {
        try {
            const res = await api.get('/products');
            setProducts(res.data);
        } catch (err) {
            console.error('Error fetching products:', err);
        }
    };

    const fetchFeatures = async (productId: string) => {
        if (!productId) { setFeatures([]); return; }
        try {
            const res = await api.get(`/products/${productId}/features`);
            setFeatures(res.data);
        } catch (err) {
            console.error('Error fetching features:', err);
        }
    };

    const handleCreateTask = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTask.feature_id) { alert('Please select a feature'); return; }
        setIsCreating(true);
        try {
            await api.post('/tasks', {
                ...newTask,
                assigned_to: newTask.assigned_to || null
            });
            setIsCreateModalOpen(false);
            setNewTask({ title: '', task_type: 'dev', assigned_to: '', requirement: '', story_points: 1, feature_id: '', product_id: '', status: 'todo', image_urls: [] });
            setFeatures([]);
            fetchAvailableTasks();
        } catch (err: any) {
            alert(err.response?.data?.message || 'Failed to create task');
        } finally {
            setIsCreating(false);
        }
    };

    const handleCreateImageUpload = async (files: FileList | null) => {
        if (!files || files.length === 0) return;
        setIsUploadingCreate(true);
        try {
            const formData = new FormData();
            for (let i = 0; i < files.length; i++) formData.append('images', files[i]);
            const res = await api.post('/tasks/upload-image', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
            setNewTask(prev => ({ ...prev, image_urls: [...prev.image_urls, ...res.data.image_urls] }));
        } catch (err) {
            alert('Failed to upload images');
        } finally {
            setIsUploadingCreate(false);
        }
    };

    const fetchAvailableTasks = async () => {
        try {
            // If selectedUser is null (Unassigned Pool), we want to see ALL unscheduled tasks
            // So we send an empty userId or a specific flag the backend handles
            const url = selectedUser === null ? '/assignments/tasks' : `/assignments/tasks?userId=${selectedUser}`;
            const res = await api.get(url);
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
            const res = await api.get(`/assignments?userId=${selectedUser || ''}&startDate=${sd}&endDate=${ed}`);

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
                image_urls: a.image_urls || [],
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

            if (!selectedUser) {
                alert('Please select a specific resource to schedule tasks.');
                return;
            }

            const sp = task.story_points || 1;
            const used = getUsedCapacity(targetDate);

            if (used + sp > MAX_CAPACITY) {
                if (!confirm(`Warning: Day capacity (${MAX_CAPACITY} SP) will be exceeded.\nCurrently used: ${used} SP, Task: ${sp} SP.\nContinue anyway?`)) {
                    return;
                }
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
                image_urls: task.image_urls || [],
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
                if (!confirm(`Warning: Day capacity (${MAX_CAPACITY} SP) will be exceeded.\nCurrently used: ${used} SP, Task: ${sp} SP.\nContinue anyway?`)) {
                    return;
                }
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
                requirement: editingTask.requirement,
                image_urls: editingTask.image_urls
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

    const handleImageUpload = async (files: FileList | null) => {
        if (!files || files.length === 0) return;
        setIsUploadingImage(true);
        try {
            const formData = new FormData();
            for (let i = 0; i < files.length; i++) {
                formData.append('images', files[i]);
            }
            const res = await api.post('/tasks/upload-image', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            const newUrls = res.data.image_urls;
            if (editingTask) {
                const currentUrls = editingTask.image_urls || [];
                setEditingTask({ ...editingTask, image_urls: [...currentUrls, ...newUrls] });
            }
        } catch (err) {
            console.error('Image upload failed:', err);
            alert('Failed to upload images');
        } finally {
            setIsUploadingImage(false);
        }
    };

    const handleRemoveImage = (urlToRemove: string) => {
        if (editingTask) {
            setEditingTask({
                ...editingTask,
                image_urls: (editingTask.image_urls || []).filter((url: string) => url !== urlToRemove)
            });
        }
    };

    const unscheduledTasks = availableTasks.filter(t => !scheduledTasks.find(st => st.task_id === t.id));

    return (
        <div className="space-y-5">
            {/* Page Header */}
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold text-gray-900">Task Assign</h1>
                <button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="bg-primary text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-secondary transition-colors shadow-sm"
                >
                    <Plus size={18} />
                    <span>Create Task</span>
                </button>
            </div>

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
                                value={selectedUser === null ? 'null' : (selectedUser || '')}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    setSelectedUser(val === 'null' ? null : Number(val));
                                }}
                            >
                                <option value="null">Unassigned Pool</option>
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

                    {/* Left Panel: Unscheduled Tasks */}
                    <div className="w-72 flex-shrink-0 flex flex-col bg-white rounded-2xl shadow-sm border border-gray-100">
                        <div className="p-4 border-b border-gray-100 bg-gray-50/70 rounded-t-2xl">
                            <h3 className="font-bold text-sm text-gray-700">Unscheduled Tasks</h3>
                            <p className="text-xs text-gray-400 mt-0.5">{unscheduledTasks.length} tasks available</p>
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
                                    {unscheduledTasks.length === 0 ? (
                                        <div className="text-center py-10 text-gray-400 text-xs">
                                            No unscheduled tasks
                                        </div>
                                    ) : (
                                        unscheduledTasks.map((task, index) => (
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
                                                                        requirement: st.requirement,
                                                                        image_urls: st.image_urls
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
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4" onClick={() => setIsEditModalOpen(false)}>
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm max-h-[80vh] flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200" onClick={(e) => e.stopPropagation()}>
                        {modalMode === 'view' ? (
                            <>
                                <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 flex-shrink-0">
                                    <h2 className="text-base font-bold text-gray-800">Task Details</h2>
                                    <button
                                        onClick={() => setIsEditModalOpen(false)}
                                        className="text-gray-400 hover:text-gray-600 transition-colors p-1"
                                    >
                                        <Plus className="rotate-45" size={20} />
                                    </button>
                                </div>
                                <div className="p-5 space-y-4 overflow-y-auto flex-1">
                                    <div>
                                        <label className="block text-[10px] font-bold text-indigo-500 uppercase tracking-[0.2em] mb-1">Product / Feature</label>
                                        <p className="text-xs font-medium text-gray-500">{editingTask.product_name} <span className="mx-1 text-gray-300">/</span> {editingTask.feature_name}</p>
                                    </div>

                                    <div>
                                        <label className="block text-[10px] font-bold text-indigo-500 uppercase tracking-[0.2em] mb-1">Task Title</label>
                                        <h3 className="text-sm font-bold text-gray-900 leading-snug">{editingTask.title}</h3>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-[10px] font-bold text-indigo-500 uppercase tracking-[0.2em] mb-1">Type</label>
                                            <span className={clsx(
                                                "inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium capitalize",
                                                editingTask.task_type === 'bug' ? "bg-red-100 text-red-700" :
                                                    editingTask.task_type === 'dev' ? "bg-blue-100 text-blue-700" :
                                                        "bg-gray-100 text-gray-700"
                                            )}>
                                                {editingTask.task_type}
                                            </span>
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-bold text-indigo-500 uppercase tracking-[0.2em] mb-1">Weight</label>
                                            <p className="text-xs font-bold text-gray-900">{editingTask.story_points} Story Points</p>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-[10px] font-bold text-indigo-500 uppercase tracking-[0.2em] mb-1">Requirement Details</label>
                                        <div className="bg-gray-50 rounded-xl p-3 border border-gray-100 max-h-[200px] overflow-y-auto">
                                            <p className="text-xs text-gray-600 leading-relaxed whitespace-pre-wrap">
                                                {editingTask.requirement || <span className="italic text-gray-400">No additional description provided.</span>}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Reference Images */}
                                    {editingTask.image_urls && editingTask.image_urls.length > 0 && (
                                        <div>
                                            <label className="block text-[10px] font-bold text-indigo-500 uppercase tracking-[0.2em] mb-1.5">Reference Images</label>
                                            <div className="grid grid-cols-2 gap-2">
                                                {editingTask.image_urls.map((url, index) => (
                                                    <div
                                                        key={index}
                                                        className="rounded-xl border border-gray-200 overflow-hidden cursor-pointer hover:shadow-md transition-shadow bg-gray-50"
                                                        onClick={() => setLightboxImage(url)}
                                                    >
                                                        <img
                                                            src={url}
                                                            alt={`Reference ${index + 1}`}
                                                            className="w-full h-24 object-cover"
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                            <div className="mt-1.5 text-[10px] text-gray-400 text-center font-medium">
                                                Click to view full size
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex pt-2">
                                        <button
                                            onClick={() => setIsEditModalOpen(false)}
                                            className="flex-1 px-4 py-2.5 bg-gray-900 text-white rounded-xl font-bold text-xs hover:bg-black shadow-lg shadow-gray-200 transition-all uppercase tracking-widest"
                                        >
                                            Close
                                        </button>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-indigo-50/30 flex-shrink-0">
                                    <h2 className="text-base font-bold text-gray-800">Edit Task</h2>
                                    <button
                                        onClick={() => setIsEditModalOpen(false)}
                                        className="text-gray-400 hover:text-gray-600 transition-colors p-1"
                                    >
                                        <Plus className="rotate-45" size={20} />
                                    </button>
                                </div>
                                <form onSubmit={handleUpdateTask} className="p-5 space-y-4 overflow-y-auto flex-1">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Task Title</label>
                                        <input
                                            type="text"
                                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                            value={editingTask.title}
                                            onChange={e => setEditingTask({ ...editingTask, title: e.target.value })}
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Description / Requirement</label>
                                        <textarea
                                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all min-h-[80px] max-h-[150px] resize-none"
                                            value={editingTask.requirement}
                                            onChange={e => setEditingTask({ ...editingTask, requirement: e.target.value })}
                                            placeholder="Add task details here..."
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Type</label>
                                            <select
                                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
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
                                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Story Points</label>
                                            <select
                                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                                value={editingTask.story_points}
                                                onChange={e => setEditingTask({ ...editingTask, story_points: parseInt(e.target.value) })}
                                            >
                                                {[1, 2, 3, 5, 8, 13].map(sp => (
                                                    <option key={sp} value={sp}>{sp} SP</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    {/* Image Upload for Edit */}
                                    <div>
                                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-1.5">Reference Images</label>
                                        <div className="grid grid-cols-3 gap-2 mb-2.5">
                                            {editingTask.image_urls && editingTask.image_urls.map((url, index) => (
                                                <div key={index} className="relative rounded-xl border border-gray-200 overflow-hidden group">
                                                    <img src={url} alt={`Task ref ${index}`} className="w-full h-16 object-cover bg-gray-50" />
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveImage(url)}
                                                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 hover:bg-red-600 transition-all shadow-md"
                                                    >
                                                        <X size={10} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                        <div
                                            onClick={() => fileInputRef.current?.click()}
                                            className="border-2 border-dashed border-gray-300 rounded-xl p-3 text-center cursor-pointer hover:border-primary hover:bg-primary/5 transition-all"
                                        >
                                            {isUploadingImage ? (
                                                <p className="text-xs text-gray-500">Uploading...</p>
                                            ) : (
                                                <>
                                                    <Upload size={18} className="mx-auto text-gray-400 mb-1" />
                                                    <p className="text-[10px] text-gray-500 font-medium">Click to upload images</p>
                                                </>
                                            )}
                                        </div>
                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            multiple
                                            accept="image/jpeg,image/png,image/gif,image/webp"
                                            className="hidden"
                                            onChange={(e) => {
                                                handleImageUpload(e.target.files);
                                                e.target.value = '';
                                            }}
                                        />
                                    </div>

                                    <div className="flex gap-3 pt-1">
                                        <button
                                            type="button"
                                            onClick={() => setIsEditModalOpen(false)}
                                            className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-600 rounded-xl font-semibold text-xs hover:bg-gray-50 transition-colors"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            className="flex-1 px-4 py-2.5 bg-primary text-white rounded-xl font-semibold text-xs hover:bg-secondary shadow-lg shadow-primary/20 transition-all"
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

            {/* ── Create Task Modal ── */}
            {isCreateModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white p-6 rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl">
                        <div className="flex justify-between items-center mb-5">
                            <h2 className="text-xl font-bold text-gray-900">Create New Task</h2>
                            <button onClick={() => setIsCreateModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={22} /></button>
                        </div>
                        <form onSubmit={handleCreateTask} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Product *</label>
                                <select className="w-full border border-gray-200 p-2.5 rounded-lg text-sm" value={newTask.product_id} onChange={e => { setNewTask({ ...newTask, product_id: e.target.value, feature_id: '' }); fetchFeatures(e.target.value); }} required>
                                    <option value="">Select a product...</option>
                                    {products.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Feature *</label>
                                <select className="w-full border border-gray-200 p-2.5 rounded-lg text-sm" value={newTask.feature_id} onChange={e => setNewTask({ ...newTask, feature_id: e.target.value })} required disabled={!newTask.product_id}>
                                    <option value="">{newTask.product_id ? 'Select a feature...' : 'Select a product first'}</option>
                                    {features.map((f: any) => <option key={f.id} value={f.id}>{f.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
                                <input type="text" className="w-full border border-gray-200 p-2.5 rounded-lg text-sm" placeholder="Task title" value={newTask.title} onChange={e => setNewTask({ ...newTask, title: e.target.value })} required />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                                    <select className="w-full border border-gray-200 p-2.5 rounded-lg text-sm" value={newTask.task_type} onChange={e => setNewTask({ ...newTask, task_type: e.target.value })}>
                                        <option value="requirement">Requirement</option>
                                        <option value="design">Design</option>
                                        <option value="dev">Dev</option>
                                        <option value="bug">Bug</option>
                                        <option value="change">Change</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Story Points</label>
                                    <select className="w-full border border-gray-200 p-2.5 rounded-lg text-sm" value={newTask.story_points} onChange={e => setNewTask({ ...newTask, story_points: parseInt(e.target.value) })}>
                                        {[1, 2, 3, 5, 8, 13].map(sp => <option key={sp} value={sp}>{sp}</option>)}
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Assign To</label>
                                <select className="w-full border border-gray-200 p-2.5 rounded-lg text-sm" value={newTask.assigned_to} onChange={e => setNewTask({ ...newTask, assigned_to: e.target.value })}>
                                    <option value="">Unassigned</option>
                                    {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                                <select className="w-full border border-gray-200 p-2.5 rounded-lg text-sm" value={newTask.status} onChange={e => setNewTask({ ...newTask, status: e.target.value })}>
                                    <option value="todo">To Do</option>
                                    <option value="in_dev">In Dev</option>
                                    <option value="testing">Testing</option>
                                    <option value="demo">In Demo</option>
                                    <option value="completed">Completed</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Requirement Description</label>
                                <textarea className="w-full border border-gray-200 p-2.5 rounded-lg text-sm" placeholder="Describe the task requirement..." rows={3} value={newTask.requirement} onChange={e => setNewTask({ ...newTask, requirement: e.target.value })} />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Reference Images (optional)</label>
                                {newTask.image_urls.length > 0 && (
                                    <div className="grid grid-cols-3 gap-2 mb-2">
                                        {newTask.image_urls.map((url, i) => (
                                            <div key={i} className="relative rounded-lg overflow-hidden border border-gray-200">
                                                <img src={url} alt="" className="w-full h-20 object-cover" />
                                                <button type="button" onClick={() => setNewTask(prev => ({ ...prev, image_urls: prev.image_urls.filter(u => u !== url) }))} className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-0.5"><X size={10} /></button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                <div onClick={() => createFileInputRef2.current?.click()} className="border-2 border-dashed border-gray-300 rounded-lg p-3 text-center cursor-pointer hover:border-primary hover:bg-primary/5 transition-all">
                                    {isUploadingCreate ? <p className="text-sm text-gray-500">Uploading...</p> : <><Upload size={16} className="mx-auto text-gray-400 mb-1" /><p className="text-xs text-gray-500">Click to attach images</p></>}
                                </div>
                                <input ref={createFileInputRef2} type="file" multiple accept="image/*" className="hidden" onChange={e => { handleCreateImageUpload(e.target.files); e.target.value = ''; }} />
                            </div>
                            <div className="flex justify-end gap-3 pt-2">
                                <button type="button" onClick={() => setIsCreateModalOpen(false)} className="px-4 py-2 text-gray-600 hover:text-gray-900 text-sm">Cancel</button>
                                <button type="submit" disabled={isCreating} className="px-6 py-2 bg-primary text-white rounded-lg text-sm font-semibold hover:bg-secondary disabled:opacity-50">
                                    {isCreating ? 'Creating...' : 'Create Task'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Image Lightbox */}
            {lightboxImage && (
                <div
                    className="fixed inset-0 bg-black/90 flex items-center justify-center z-[200] p-4 cursor-pointer"
                    onClick={() => setLightboxImage(null)}
                >
                    <button
                        onClick={() => setLightboxImage(null)}
                        className="absolute top-4 right-4 text-white/70 hover:text-white transition-colors z-10"
                    >
                        <X size={32} />
                    </button>
                    <img
                        src={lightboxImage}
                        alt="Full size reference"
                        className="max-w-[90vw] max-h-[90vh] object-contain rounded-lg shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    />
                </div>
            )}
        </div>
    );
};

export default TaskAssign;
