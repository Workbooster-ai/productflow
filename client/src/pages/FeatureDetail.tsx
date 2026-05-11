import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '../api/axios';
import { Plus, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import TaskKanban from '../components/TaskKanban';
import RaiseDoubtButton from '../components/RaiseDoubtButton';
import DoubtsList from '../components/DoubtsList';
import { useAuth } from '../context/AuthContext';

const FeatureDetail = () => {
    const { id } = useParams();
    const queryClient = useQueryClient();
    const { user } = useAuth();
    const isArchitectOrLead = user?.role === 'architect' || user?.role === 'lead';
    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

    // Task Form State
    const [newTask, setNewTask] = useState({
        title: '',
        task_type: 'dev',
        assigned_to: '',
        requirement: '',
        story_points: 1,
        status: 'not_started'
    });

    const { data: feature, isLoading: isFeatureLoading } = useQuery({
        queryKey: ['feature', id],
        queryFn: async () => {
            const res = await axios.get(`/features/${id}`);
            return res.data;
        },
        retry: false
    });

    const { data: tasks } = useQuery({
        queryKey: ['tasks', id],
        queryFn: async () => {
            const res = await axios.get(`/features/${id}/tasks`);
            return res.data;
        }
    });

    const { data: users } = useQuery({
        queryKey: ['users'],
        queryFn: async () => {
            const res = await axios.get('/users');
            return res.data;
        }
    });

    const createTaskMutation = useMutation({
        mutationFn: (data: any) => axios.post('/tasks', { ...data, feature_id: id }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['tasks', id] });
            closeTaskModal();
        }
    });

    const updateTaskMutation = useMutation({
        mutationFn: ({ taskId, data }: { taskId: string; data: any }) =>
            axios.put(`/tasks/${taskId}`, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['tasks', id] });
            closeTaskModal();
        }
    });

    const openCreateTaskModal = () => {
        setIsEditMode(false);
        setEditingTaskId(null);
        setNewTask({ title: '', task_type: 'dev', assigned_to: '', requirement: '', story_points: 1, status: 'not_started' });
        setIsTaskModalOpen(true);
    };

    const openEditTaskModal = (task: any) => {
        setIsEditMode(true);
        setEditingTaskId(task.id);
        setNewTask({
            title: task.title,
            task_type: task.task_type,
            assigned_to: task.assigned_to || '',
            requirement: task.requirement || '',
            story_points: task.story_points || 1,
            status: task.status || 'not_started'
        });
        setIsTaskModalOpen(true);
    };

    const closeTaskModal = () => {
        setIsTaskModalOpen(false);
        setIsEditMode(false);
        setEditingTaskId(null);
        setNewTask({ title: '', task_type: 'dev', assigned_to: '', requirement: '', story_points: 1, status: 'not_started' });
    };



    if (isFeatureLoading) return <div className="p-8">Loading feature details...</div>;
    if (!feature) return <div className="p-8 text-red-500">Feature not found</div>;

    return (
        <div className="p-6">
            <div className="flex items-center space-x-2 text-sm text-gray-500 mb-4">
                <Link to="/products" className="hover:text-primary">Products</Link>
                <ChevronRight size={14} />
                <Link to={`/products/${feature.product_id}`} className="hover:text-primary">Product Detail</Link>
                <ChevronRight size={14} />
                <span className="text-gray-900 font-medium">{feature.name}</span>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
                <div className="flex justify-between items-start mb-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">{feature.name}</h1>
                        <p className="text-gray-600 mt-1">{feature.business_goal}</p>
                    </div>
                    <span className={`px-3 py-1 rounded text-sm font-semibold uppercase tracking-wider
                        ${feature.status === 'closed' ? 'bg-green-100 text-green-800' :
                            feature.status === 'changes' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'}`}>
                        {feature.status.replace('_', ' ')}
                    </span>
                </div>
                {/* Raise Doubt Button - Available for ALL team members */}
                <div className="flex justify-end">
                    <RaiseDoubtButton entityType="feature" entityId={Number(id)} entityName={feature.name} />
                </div>
            </div>

            {/* Doubts Section - Only visible for Architect/Lead */}
            {isArchitectOrLead && (
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
                    <h2 className="text-lg font-bold mb-4">Doubts & Clarifications</h2>
                    <DoubtsList entityType="feature" entityId={Number(id)} />
                </div>
            )}

            <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-bold">Task Board</h2>
                <button
                    onClick={openCreateTaskModal}
                    className="bg-primary text-white px-3 py-1.5 rounded text-sm flex items-center space-x-2 hover:bg-secondary"
                >
                    <Plus size={16} />
                    <span>Create Task</span>
                </button>
            </div>

            <TaskKanban
                tasks={tasks || []}
                isLoading={isFeatureLoading}
                onTaskClick={openEditTaskModal}
            />

            {/* Create/Edit Task Modal */}
            {isTaskModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white p-6 rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
                        <h2 className="text-lg font-bold mb-4">{isEditMode ? 'Edit Task' : 'Create One-Day Task'}</h2>
                        <form onSubmit={(e) => {
                            e.preventDefault();
                            if (isEditMode && editingTaskId) {
                                updateTaskMutation.mutate({ taskId: editingTaskId, data: newTask });
                            } else {
                                createTaskMutation.mutate(newTask);
                            }
                        }}>
                            <div className="mb-3">
                                <label className="block text-sm font-medium mb-1">Title</label>
                                <input
                                    type="text"
                                    className="w-full border p-2 rounded"
                                    placeholder="Task Title"
                                    value={newTask.title}
                                    onChange={e => setNewTask({ ...newTask, title: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3 mb-3">
                                <div>
                                    <label className="block text-sm font-medium mb-1">Type</label>
                                    <select
                                        className="w-full border p-2 rounded"
                                        value={newTask.task_type}
                                        onChange={e => setNewTask({ ...newTask, task_type: e.target.value })}
                                    >
                                        <option value="requirement">Requirement</option>
                                        <option value="design">Design</option>
                                        <option value="dev">Dev</option>
                                        <option value="bug">Bug</option>
                                        <option value="change">Change</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium mb-1">Assign To</label>
                                    <select
                                        className="w-full border p-2 rounded"
                                        value={newTask.assigned_to}
                                        onChange={e => setNewTask({ ...newTask, assigned_to: e.target.value })}
                                    >
                                        <option value="">Unassigned</option>
                                        {users?.map((u: any) => (
                                            <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3 mb-3">
                                <div>
                                    <label className="block text-sm font-medium mb-1">Story Points</label>
                                    <select
                                        className="w-full border p-2 rounded"
                                        value={newTask.story_points}
                                        onChange={e => setNewTask({ ...newTask, story_points: parseInt(e.target.value) })}
                                    >
                                        <option value={1}>1</option>
                                        <option value={2}>2</option>
                                        <option value={3}>3</option>
                                        <option value={5}>5</option>
                                        <option value={8}>8</option>
                                        <option value={13}>13</option>
                                    </select>
                                </div>
                                {isEditMode && (
                                    <div>
                                        <label className="block text-sm font-medium mb-1">Status</label>
                                        <select
                                            className="w-full border p-2 rounded"
                                            value={newTask.status}
                                            onChange={e => setNewTask({ ...newTask, status: e.target.value })}
                                        >
                                            <option value="not_started">Not Started</option>
                                            <option value="in_development">In Development</option>
                                            <option value="tested">Tested</option>
                                            <option value="demo">Demo</option>
                                            <option value="completed">Completed</option>
                                        </select>
                                    </div>
                                )}
                            </div>

                            <div className="mb-3">
                                <label className="block text-sm font-medium mb-1">Requirement</label>
                                <textarea
                                    className="w-full border p-2 rounded"
                                    placeholder="What is the requirement?"
                                    value={newTask.requirement}
                                    onChange={e => setNewTask({ ...newTask, requirement: e.target.value })}
                                />
                            </div>

                            <div className="flex justify-end space-x-3 mt-4">
                                <button type="button" onClick={closeTaskModal} className="text-gray-600">Cancel</button>
                                <button type="submit" className="bg-primary text-white px-4 py-2 rounded">
                                    {isEditMode ? 'Update Task' : 'Create Task'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FeatureDetail;
