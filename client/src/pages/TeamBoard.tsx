
import React, { useState, useEffect, useRef } from 'react';
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd';
import { format, addDays } from 'date-fns';
import api from '../api/axios';
import {
    Calendar, Users, ListTodo, Edit2,
    X, Plus, Maximize2, CheckCircle2, Clock, PlayCircle, AlertCircle
} from 'lucide-react';
import clsx from 'clsx';

interface User {
    id: number;
    name: string;
    role: string;
}

interface Task {
    id: number;
    title: string;
    feature_name: string;
    product_name: string;
    story_points: number;
    task_type: string;
    status: string;
    requirement?: string;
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
    assigned_to: number;
    assigned_date: string;
    requirement?: string;
    image_urls?: string[];
}

const MAX_CAPACITY = 8;

const TeamBoard = () => {
    const [users, setUsers] = useState<User[]>([]);
    const [allAssignments, setAllAssignments] = useState<ScheduledTask[]>([]);
    const [backlog, setBacklog] = useState<Task[]>([]);
    const [selectedDate, setSelectedDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));

    // Modal state
    const [editingTask, setEditingTask] = useState<any>(null);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState<'view' | 'edit'>('view');
    const [lightboxImage, setLightboxImage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        fetchUsers();
        fetchBacklog();
    }, []);

    useEffect(() => {
        fetchAssignments();
    }, [selectedDate]);

    const fetchUsers = async () => {
        try {
            const res = await api.get('/users');
            // Filter out clients and founders/architects if they don't do tasks?
            // Actually managers want to see everyone who can be assigned tasks.
            const validRoles = ['architect', 'lead', 'developer', 'tester'];
            setUsers(res.data.filter((u: any) => validRoles.includes(u.role)));
        } catch (err) {
            console.error('Error fetching users:', err);
        }
    };

    const fetchBacklog = async () => {
        try {
            const res = await api.get('/assignments/tasks');
            setBacklog(res.data);
        } catch (err) {
            console.error('Error fetching backlog:', err);
        }
    };

    const fetchAssignments = async () => {
        try {
            // Fetch all assignments for the selected date
            const res = await api.get(`/assignments?startDate=${selectedDate}&endDate=${selectedDate}`);
            const mapped: ScheduledTask[] = res.data.map((a: any) => ({
                assignment_id: a.id,
                task_id: a.task_id,
                task_title: a.title || a.task_title,
                feature_name: a.feature_name || '',
                product_name: a.product_name || '',
                story_points: a.hours || a.task_story_points || 0,
                task_type: a.task_type || 'dev',
                task_status: a.task_status || 'todo',
                assigned_to: a.user_id,
                assigned_date: selectedDate,
                requirement: a.requirement || '',
                image_urls: a.image_urls || [],
            }));
            setAllAssignments(mapped);
        } catch (err) {
            console.error('Error fetching assignments:', err);
        }
    };

    const handleDragEnd = async (result: DropResult) => {
        const { source, destination, draggableId } = result;
        if (!destination) return;
        if (source.droppableId === destination.droppableId) return;

        const isFromBacklog = source.droppableId === 'backlog';
        const isFromUser = source.droppableId.startsWith('user-');
        const isToUser = destination.droppableId.startsWith('user-');

        if (!isToUser) return;

        const targetUserId = parseInt(destination.droppableId.replace('user-', ''));
        const targetUser = users.find(u => u.id === targetUserId);
        if (!targetUser) return;

        // Case 1: Backlog → User
        if (isFromBacklog) {
            const taskId = parseInt(draggableId.replace('task-', ''));
            const task = backlog.find(t => t.id === taskId);
            if (!task) return;

            const sp = task.story_points || 1;
            const userTotal = allAssignments
                .filter(a => a.assigned_to === targetUserId)
                .reduce((sum, a) => sum + a.story_points, 0);

            if (userTotal + sp > MAX_CAPACITY) {
                if (!confirm(`Warning: ${targetUser.name}'s daily capacity (${MAX_CAPACITY} SP) will be exceeded. Continue?`)) return;
            }

            // Optimistic update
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
                assigned_to: targetUserId,
                assigned_date: selectedDate,
                image_urls: task.image_urls || [],
            };

            setAllAssignments(prev => [...prev, newScheduled]);
            setBacklog(prev => prev.filter(t => t.id !== taskId));

            try {
                await api.post('/assignments', {
                    task_id: taskId,
                    user_id: targetUserId,
                    assigned_date: selectedDate,
                    hours: sp,
                });
                fetchAssignments();
                fetchBacklog();
            } catch (err) {
                console.error('Error scheduling:', err);
                fetchAssignments();
                fetchBacklog();
                alert('Failed to assign task.');
            }
        }

        // Case 2: User A → User B (Reassign)
        if (isFromUser) {
            const assignmentId = parseInt(draggableId.replace('scheduled-', ''));
            const existing = allAssignments.find(a => a.assignment_id === assignmentId);
            if (!existing) return;

            const sp = existing.story_points || 1;
            const userTotal = allAssignments
                .filter(a => a.assigned_to === targetUserId)
                .reduce((sum, a) => sum + a.story_points, 0);

            if (userTotal + sp > MAX_CAPACITY) {
                if (!confirm(`Warning: ${targetUser.name}'s daily capacity (${MAX_CAPACITY} SP) will be exceeded. Continue?`)) return;
            }

            // Optimistic update
            setAllAssignments(prev => prev.map(a =>
                a.assignment_id === assignmentId ? { ...a, assigned_to: targetUserId } : a
            ));

            try {
                await api.delete(`/assignments/${assignmentId}`);
                await api.post('/assignments', {
                    task_id: existing.task_id,
                    user_id: targetUserId,
                    assigned_date: selectedDate,
                    hours: sp,
                });
                fetchAssignments();
            } catch (err) {
                console.error('Error reassigning:', err);
                fetchAssignments();
                alert('Failed to reassign task.');
            }
        }
    };

    const handleRemoveAssignment = async (assignmentId: number) => {
        if (!confirm('Unschedule this task?')) return;
        try {
            await api.delete(`/assignments/${assignmentId}`);
            fetchAssignments();
            fetchBacklog();
        } catch (err) {
            console.error('Error unscheduling:', err);
        }
    };

    const handleImageUpload = async (files: FileList | null) => {
        if (!files || files.length === 0) return;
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
        }
    };

    const handleRemoveImage = (url: string) => {
        if (editingTask) {
            setEditingTask({
                ...editingTask,
                image_urls: (editingTask.image_urls || []).filter((u: string) => u !== url)
            });
        }
    };

    const handleUpdateTask = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.put(`/tasks/${editingTask.id}`, editingTask);
            setIsEditModalOpen(false);
            fetchAssignments();
            fetchBacklog();
        } catch (err) {
            console.error('Update error:', err);
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'completed': return <CheckCircle2 size={12} className="text-green-500" />;
            case 'testing': return <Clock size={12} className="text-blue-500" />;
            case 'in_dev': return <PlayCircle size={12} className="text-indigo-500" />;
            default: return <AlertCircle size={12} className="text-gray-400" />;
        }
    };

    const dateTabs = [
        { label: 'Yesterday', date: format(addDays(new Date(), -1), 'yyyy-MM-dd') },
        { label: 'Today', date: format(new Date(), 'yyyy-MM-dd') },
        { label: 'Tomorrow', date: format(addDays(new Date(), 1), 'yyyy-MM-dd') },
    ];

    return (
        <div className="flex flex-col h-[calc(100vh-140px)]">
            {/* Header / Tabs */}
            <div className="flex justify-between items-center mb-6">
                <div className="flex gap-1 bg-white p-1 rounded-xl shadow-sm border border-gray-100">
                    {dateTabs.map(tab => (
                        <button
                            key={tab.date}
                            onClick={() => setSelectedDate(tab.date)}
                            className={clsx(
                                "px-6 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all",
                                selectedDate === tab.date
                                    ? "bg-primary text-white shadow-lg shadow-primary/20"
                                    : "text-gray-500 hover:bg-gray-50"
                            )}
                        >
                            {tab.label}
                        </button>
                    ))}
                    <div className="w-px bg-gray-100 mx-1 self-stretch" />
                    <div className="flex items-center px-3 gap-2">
                        <Calendar size={14} className="text-accent" />
                        <input
                            type="date"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            className="text-xs font-bold text-gray-700 bg-transparent border-none p-0 focus:ring-0 cursor-pointer"
                        />
                    </div>
                </div>

                <div className="flex items-center gap-3 text-sm font-medium text-gray-500">
                    <Users size={18} className="text-accent" />
                    <span>{users.length} Team Members</span>
                </div>
            </div>

            <DragDropContext onDragEnd={handleDragEnd}>
                <div className="flex-1 flex gap-6 min-h-0 overflow-hidden">

                    {/* Left: Backlog Pool */}
                    <div className="w-80 flex flex-col bg-white rounded-2xl shadow-sm border border-gray-100">
                        <div className="p-4 border-b border-gray-100 bg-gray-50/70 rounded-t-2xl flex justify-between items-center">
                            <div>
                                <h3 className="font-bold text-sm text-gray-700">Backlog Pool</h3>
                                <p className="text-[10px] text-gray-400 uppercase tracking-widest">Unscheduled Tasks</p>
                            </div>
                            <span className="bg-white px-2 py-0.5 rounded-full border border-gray-200 text-[10px] font-bold text-gray-500">
                                {backlog.length}
                            </span>
                        </div>

                        <Droppable droppableId="backlog">
                            {(provided, snapshot) => (
                                <div
                                    ref={provided.innerRef}
                                    {...provided.droppableProps}
                                    className={clsx(
                                        "flex-1 p-3 space-y-3 overflow-y-auto",
                                        snapshot.isDraggingOver ? "bg-indigo-50/30" : ""
                                    )}
                                >
                                    {backlog.map((task, index) => (
                                        <Draggable key={task.id} draggableId={`task-${task.id}`} index={index}>
                                            {(provided, snapshot) => (
                                                <div
                                                    ref={provided.innerRef}
                                                    {...provided.draggableProps}
                                                    {...provided.dragHandleProps}
                                                    className={clsx(
                                                        "bg-white border border-gray-200 rounded-xl p-3 shadow-sm cursor-grab active:cursor-grabbing group transition-all",
                                                        snapshot.isDragging ? "shadow-xl ring-2 ring-primary/20 rotate-1 border-primary" : "hover:border-primary/40 hover:shadow-md"
                                                    )}
                                                    onClick={() => {
                                                        setEditingTask(task);
                                                        setModalMode('view');
                                                        setIsEditModalOpen(true);
                                                    }}
                                                >
                                                    <div className="text-[9px] text-accent font-bold uppercase tracking-tighter mb-1 truncate">
                                                        {task.product_name} • {task.feature_name}
                                                    </div>
                                                    <h4 className="text-xs font-bold text-gray-800 leading-snug mb-2 line-clamp-2">
                                                        {task.title}
                                                    </h4>
                                                    <div className="flex justify-between items-center">
                                                        <span className={clsx(
                                                            "text-[9px] font-black px-1.5 py-0.5 rounded-md",
                                                            task.story_points >= 5 ? "bg-red-50 text-red-600" :
                                                                task.story_points >= 3 ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-600"
                                                        )}>
                                                            {task.story_points} SP
                                                        </span>
                                                        <span className="text-[9px] text-gray-400 uppercase font-bold">{task.task_type}</span>
                                                    </div>
                                                </div>
                                            )}
                                        </Draggable>
                                    ))}
                                    {provided.placeholder}
                                </div>
                            )}
                        </Droppable>
                    </div>

                    {/* Right: Team Grid */}
                    <div className="flex-1 flex overflow-x-auto pb-4 gap-4">
                        {users.map(user => {
                            const userTasks = allAssignments.filter(a => a.assigned_to === user.id);
                            const totalSP = userTasks.reduce((sum, a) => sum + a.story_points, 0);
                            const capacityRatio = Math.min(totalSP / MAX_CAPACITY, 1.2);

                            return (
                                <div key={user.id} className="w-72 flex-shrink-0 flex flex-col bg-white rounded-2xl shadow-sm border border-gray-100">
                                    {/* User Header */}
                                    <div className="p-4 border-b border-gray-100">
                                        <div className="flex items-center gap-3 mb-3">
                                            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white font-black shadow-inner shadow-black/10">
                                                {user.name.charAt(0)}
                                            </div>
                                            <div>
                                                <h4 className="text-sm font-bold text-gray-800">{user.name}</h4>
                                                <p className="text-[10px] text-gray-400 uppercase tracking-widest leading-none">{user.role}</p>
                                            </div>
                                        </div>

                                        {/* Capacity Meter */}
                                        <div className="space-y-1.5">
                                            <div className="flex justify-between items-center text-[10px] font-bold">
                                                <span className="text-gray-500 uppercase tracking-tight">Daily Load</span>
                                                <span className={clsx(
                                                    totalSP > MAX_CAPACITY ? "text-red-500" :
                                                        totalSP >= MAX_CAPACITY - 2 ? "text-amber-500" : "text-emerald-500"
                                                )}>
                                                    {totalSP} / {MAX_CAPACITY} SP
                                                </span>
                                            </div>
                                            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                                <div
                                                    className={clsx(
                                                        "h-full rounded-full transition-all duration-500",
                                                        totalSP > MAX_CAPACITY ? "bg-red-500" :
                                                            totalSP >= MAX_CAPACITY - 2 ? "bg-amber-500" : "bg-emerald-500"
                                                    )}
                                                    style={{ width: `${Math.min(capacityRatio * 100, 100)}%` }}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* User Drop Zone */}
                                    <Droppable droppableId={`user-${user.id}`}>
                                        {(provided, snapshot) => (
                                            <div
                                                ref={provided.innerRef}
                                                {...provided.droppableProps}
                                                className={clsx(
                                                    "flex-1 p-3 space-y-3 overflow-y-auto transition-colors",
                                                    snapshot.isDraggingOver ? "bg-accent/5" : "bg-gray-50/30"
                                                )}
                                            >
                                                {userTasks.length === 0 && (
                                                    <div className="flex flex-col items-center justify-center h-32 border-2 border-dashed border-gray-200 rounded-2xl opacity-40">
                                                        <ListTodo size={24} className="text-gray-300 mb-2" />
                                                        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400">No Tasks</p>
                                                    </div>
                                                )}

                                                {userTasks.map((st, idx) => (
                                                    <Draggable key={st.assignment_id} draggableId={`scheduled-${st.assignment_id}`} index={idx}>
                                                        {(provided, snapshot) => (
                                                            <div
                                                                ref={provided.innerRef}
                                                                {...provided.draggableProps}
                                                                {...provided.dragHandleProps}
                                                                className={clsx(
                                                                    "bg-white border rounded-xl overflow-hidden shadow-sm group relative",
                                                                    snapshot.isDragging ? "shadow-2xl ring-2 ring-primary/40 scale-105 z-50 border-primary" : "hover:shadow-md hover:border-accent/40"
                                                                )}
                                                                onClick={() => {
                                                                    setEditingTask({
                                                                        id: st.task_id,
                                                                        title: st.task_title,
                                                                        feature_name: st.feature_name,
                                                                        product_name: st.product_name,
                                                                        story_points: st.story_points,
                                                                        task_type: st.task_type,
                                                                        status: st.task_status,
                                                                        requirement: st.requirement,
                                                                        image_urls: st.image_urls
                                                                    });
                                                                    setModalMode('view');
                                                                    setIsEditModalOpen(true);
                                                                }}
                                                            >
                                                                {/* Task Status Indicator */}
                                                                <div className={clsx(
                                                                    "h-1",
                                                                    st.task_status === 'completed' ? "bg-green-500" :
                                                                        st.task_status === 'testing' ? "bg-blue-500" :
                                                                            st.task_status === 'in_dev' ? "bg-indigo-500" : "bg-gray-200"
                                                                )} />

                                                                <div className="p-3">
                                                                    <div className="flex justify-between items-start gap-2 mb-2">
                                                                        <h5 className="font-bold text-xs text-gray-800 leading-tight flex-1 line-clamp-2">
                                                                            {st.task_title}
                                                                        </h5>
                                                                        <div className="flex gap-1 ml-auto opacity-0 group-hover:opacity-100 transition-opacity">
                                                                            <button
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    handleRemoveAssignment(st.assignment_id);
                                                                                }}
                                                                                className="p-1 hover:bg-red-50 text-gray-300 hover:text-red-500 rounded"
                                                                            >
                                                                                <X size={12} />
                                                                            </button>
                                                                        </div>
                                                                    </div>

                                                                    <div className="flex justify-between items-center">
                                                                        <div className="flex items-center gap-1.5">
                                                                            {getStatusIcon(st.task_status)}
                                                                            <span className="text-[10px] font-bold text-gray-500">{st.story_points} SP</span>
                                                                        </div>

                                                                        {st.image_urls && st.image_urls.length > 0 && (
                                                                            <div className="flex -space-x-1.5">
                                                                                {st.image_urls.slice(0, 3).map((url, i) => (
                                                                                    <div key={i} className="w-5 h-5 rounded-full border-2 border-white overflow-hidden ring-1 ring-gray-100">
                                                                                        <img src={url} alt="ref" className="w-full h-full object-cover" />
                                                                                    </div>
                                                                                ))}
                                                                                {st.image_urls.length > 3 && (
                                                                                    <div className="w-5 h-5 rounded-full bg-gray-100 border-2 border-white flex items-center justify-center text-[8px] font-bold text-gray-500">
                                                                                        +{st.image_urls.length - 3}
                                                                                    </div>
                                                                                )}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>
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

            {/* Reuse Modal logic from TaskAssign/Tasks but themed for Board */}
            {isEditModalOpen && editingTask && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
                        {modalMode === 'view' ? (
                            <>
                                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                                    <div className="flex items-center gap-3 text-xs font-bold text-primary uppercase tracking-widest">
                                        <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center text-white">
                                            <ListTodo size={16} />
                                        </div>
                                        <div>
                                            {editingTask.product_name} / {editingTask.feature_name}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => setModalMode('edit')}
                                            className="p-2 hover:bg-gray-100 rounded-xl text-gray-400 hover:text-primary transition-all"
                                        >
                                            <Edit2 size={18} />
                                        </button>
                                        <button onClick={() => setIsEditModalOpen(false)} className="p-2 hover:bg-red-50 rounded-xl text-gray-400 hover:text-red-500 transition-all">
                                            <X size={20} />
                                        </button>
                                    </div>
                                </div>
                                <div className="p-8 space-y-6 overflow-y-auto">
                                    <div>
                                        <label className="text-[10px] font-black text-primary uppercase tracking-widest block mb-2 opacity-50">Task Title</label>
                                        <h2 className="text-2xl font-black text-gray-800 leading-tight">{editingTask.title}</h2>
                                    </div>

                                    <div className="grid grid-cols-3 gap-6 bg-gray-50/50 p-6 rounded-3xl border border-gray-100">
                                        <div>
                                            <label className="text-[10px] font-black text-primary uppercase tracking-widest block mb-1 opacity-50">Status</label>
                                            <div className="flex items-center gap-2">
                                                <div className={clsx("w-2 h-2 rounded-full", {
                                                    'bg-gray-400': editingTask.status === 'todo',
                                                    'bg-indigo-500': editingTask.status === 'in_dev',
                                                    'bg-blue-500': editingTask.status === 'testing',
                                                    'bg-green-500': editingTask.status === 'completed'
                                                })} />
                                                <span className="text-xs font-bold uppercase tracking-wider">{editingTask.status?.replace('_', ' ')}</span>
                                            </div>
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-black text-primary uppercase tracking-widest block mb-1 opacity-50">Load</label>
                                            <p className="text-xs font-bold text-gray-800">{editingTask.story_points} points</p>
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-black text-primary uppercase tracking-widest block mb-1 opacity-50">Type</label>
                                            <p className="text-xs font-bold text-gray-800 uppercase italic">{editingTask.task_type}</p>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="text-[10px] font-black text-primary uppercase tracking-widest block mb-2 opacity-50">Description</label>
                                        <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 min-h-[100px] text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">
                                            {editingTask.requirement || "No detailed description provided."}
                                        </div>
                                    </div>

                                    {editingTask.image_urls && editingTask.image_urls.length > 0 && (
                                        <div>
                                            <label className="text-[10px] font-black text-primary uppercase tracking-widest block mb-3 opacity-50">Attachments</label>
                                            <div className="grid grid-cols-3 gap-3">
                                                {editingTask.image_urls.map((url: string, i: number) => (
                                                    <div
                                                        key={i}
                                                        className="aspect-square rounded-2xl overflow-hidden border border-gray-100 cursor-zoom-in group relative"
                                                        onClick={() => setLightboxImage(url)}
                                                    >
                                                        <img src={url} className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                                                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                                                            <Maximize2 className="text-white" size={20} />
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <div className="p-6 bg-gray-50/50 border-t border-gray-100">
                                    <button
                                        onClick={() => setIsEditModalOpen(false)}
                                        className="w-full py-4 bg-gray-900 text-white rounded-2xl font-bold uppercase tracking-widest hover:bg-black transition-all shadow-xl shadow-gray-200"
                                    >
                                        Close Details
                                    </button>
                                </div>
                            </>
                        ) : (
                            <form onSubmit={handleUpdateTask} className="flex flex-col flex-1 overflow-hidden">
                                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-indigo-50/30">
                                    <h2 className="text-lg font-black text-gray-800 uppercase tracking-widest">Update Task</h2>
                                    <button type="button" onClick={() => setModalMode('view')} className="p-2 text-gray-400 hover:text-indigo-500 rounded-xl transition-all">
                                        <Maximize2 size={20} className="rotate-45" />
                                    </button>
                                </div>

                                <div className="p-8 space-y-5 overflow-y-auto flex-1">
                                    <div>
                                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Title</label>
                                        <input
                                            type="text"
                                            className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-5 py-4 text-sm font-bold focus:ring-2 focus:ring-primary/10 focus:border-primary outline-none"
                                            value={editingTask.title}
                                            onChange={e => setEditingTask({ ...editingTask, title: e.target.value })}
                                            required
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-5">
                                        <div>
                                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Status</label>
                                            <select
                                                className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-5 py-4 text-sm font-bold"
                                                value={editingTask.status}
                                                onChange={e => setEditingTask({ ...editingTask, status: e.target.value })}
                                            >
                                                <option value="todo">To Do</option>
                                                <option value="in_dev">In Dev</option>
                                                <option value="testing">Testing</option>
                                                <option value="demo">Demo</option>
                                                <option value="completed">Completed</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Story Points</label>
                                            <select
                                                className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-5 py-4 text-sm font-bold"
                                                value={editingTask.story_points}
                                                onChange={e => setEditingTask({ ...editingTask, story_points: parseInt(e.target.value) })}
                                            >
                                                {[1, 2, 3, 5, 8, 13].map(sp => <option key={sp} value={sp}>{sp} SP</option>)}
                                            </select>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">Requirements</label>
                                        <textarea
                                            className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-5 py-4 text-sm min-h-[120px]"
                                            value={editingTask.requirement}
                                            onChange={e => setEditingTask({ ...editingTask, requirement: e.target.value })}
                                        />
                                    </div>

                                    <div>
                                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-3">Manage Images</label>
                                        <div className="grid grid-cols-4 gap-3 mb-4">
                                            {editingTask.image_urls?.map((url: string, i: number) => (
                                                <div key={i} className="aspect-square rounded-xl overflow-hidden border relative group">
                                                    <img src={url} className="w-full h-full object-cover" />
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveImage(url)}
                                                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                                    >
                                                        <X size={10} />
                                                    </button>
                                                </div>
                                            ))}
                                            <button
                                                type="button"
                                                onClick={() => fileInputRef.current?.click()}
                                                className="aspect-square border-2 border-dashed border-gray-200 rounded-xl flex items-center justify-center text-gray-400 hover:border-primary hover:text-primary transition-all"
                                            >
                                                <Plus size={24} />
                                            </button>
                                        </div>
                                        <input
                                            ref={fileInputRef}
                                            type="file" multiple accept="image/*" className="hidden"
                                            onChange={e => handleImageUpload(e.target.files)}
                                        />
                                    </div>
                                </div>

                                <div className="p-6 bg-gray-50 border-t border-gray-100 grid grid-cols-2 gap-4">
                                    <button
                                        type="button"
                                        onClick={() => setModalMode('view')}
                                        className="py-4 border border-gray-200 text-gray-500 rounded-2xl font-bold uppercase tracking-widest"
                                    >
                                        Back to View
                                    </button>
                                    <button
                                        type="submit"
                                        className="py-4 bg-primary text-white rounded-2xl font-bold uppercase tracking-widest shadow-xl shadow-primary/20 hover:bg-black transition-all"
                                    >
                                        Save Changes
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}

            {lightboxImage && (
                <div
                    className="fixed inset-0 bg-black/95 z-[200] flex items-center justify-center p-10 cursor-zoom-out"
                    onClick={() => setLightboxImage(null)}
                >
                    <img src={lightboxImage} className="max-w-full max-h-full object-contain shadow-2xl" />
                    <button className="absolute top-10 right-10 text-white/50 hover:text-white transition-colors">
                        <X size={40} />
                    </button>
                </div>
            )}
        </div>
    );
};

export default TeamBoard;
