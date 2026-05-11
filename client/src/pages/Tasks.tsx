import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '../api/axios';
import { Plus, BarChart3, ListTodo, Columns, Calendar, ChevronLeft, ChevronRight, Pencil, Trash2, X, Upload } from 'lucide-react';
import TaskKanban from '../components/TaskKanban';
import { useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import RaiseDoubtButton from '../components/RaiseDoubtButton';
import DoubtsList from '../components/DoubtsList';
import { format, addDays } from 'date-fns';
import clsx from 'clsx';

type TabType = 'my-tasks' | 'kanban' | 'dashboard';

const Tasks = () => {
    const queryClient = useQueryClient();
    const { user } = useAuth();
    const [selectedTask, setSelectedTask] = useState<any>(null);
    const [modalMode, setModalMode] = useState<'view' | 'edit'>('view');
    const [activeTab, setActiveTab] = useState<TabType>('kanban');
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [selectedEmployee, setSelectedEmployee] = useState('');
    const [selectedProductFilter, setSelectedProductFilter] = useState('');
    const [selectedDate, setSelectedDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
    const [kanbanDate, setKanbanDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
    const [isUploadingImage, setIsUploadingImage] = useState(false);
    const [lightboxImage, setLightboxImage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const createFileInputRef = useRef<HTMLInputElement>(null);

    // New Task Form State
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

    // Check if user is architect or lead
    const isArchitectOrLead = user?.role === 'architect' || user?.role === 'lead';

    const { data: myTasks, isLoading: isLoadingMyTasks } = useQuery({
        queryKey: ['my-tasks'],
        queryFn: async () => {
            const res = await axios.get('/tasks/my-tasks');
            return res.data;
        },
        enabled: activeTab === 'my-tasks' || (activeTab === 'kanban' && !isArchitectOrLead)
    });

    // Fetch date-wise assignments for My Tasks tab
    const { data: myDateAssignments, isLoading: isLoadingDateAssignments } = useQuery({
        queryKey: ['my-date-assignments', selectedDate],
        queryFn: async () => {
            const res = await axios.get(`/assignments/my?date=${selectedDate}`);
            return res.data;
        },
        enabled: activeTab === 'my-tasks'
    });

    // Fetch date-wise assignments for Kanban date filter
    const { data: kanbanDateAssignments } = useQuery({
        queryKey: ['kanban-date-assignments', kanbanDate, selectedEmployee, user?.id, isArchitectOrLead],
        queryFn: async () => {
            let url = `/assignments?startDate=${kanbanDate}&endDate=${kanbanDate}`;
            if (isArchitectOrLead) {
                // Architect/lead can filter by any employee
                if (selectedEmployee) url += `&userId=${selectedEmployee}`;
            } else {
                // Non-architect/lead: always filter by their own ID
                url += `&userId=${user?.id}`;
            }
            const res = await axios.get(url);
            return res.data;
        },
        enabled: activeTab === 'kanban' && !!kanbanDate
    });

    const { data: allTasks, isLoading: isLoadingAllTasks } = useQuery({
        queryKey: ['all-tasks'],
        queryFn: async () => {
            const res = await axios.get('/tasks/all');
            return res.data;
        },
        enabled: ['kanban', 'dashboard'].includes(activeTab) && isArchitectOrLead
    });

    // Fetch users list for assignment (only for architects/leads)
    const { data: users } = useQuery({
        queryKey: ['users'],
        queryFn: async () => {
            const res = await axios.get('/users');
            return res.data;
        },
        enabled: isArchitectOrLead
    });

    // Fetch products for task creation and filtering
    const { data: products } = useQuery({
        queryKey: ['products'],
        queryFn: async () => {
            const res = await axios.get('/products');
            return res.data;
        }
    });

    // Fetch features for selected product
    const { data: features } = useQuery({
        queryKey: ['features-by-product', newTask.product_id],
        queryFn: async () => {
            const res = await axios.get(`/products/${newTask.product_id}/features`);
            return res.data;
        },
        enabled: !!newTask.product_id
    });

    const createTaskMutation = useMutation({
        mutationFn: async (data: any) => {
            return axios.post('/tasks', data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
            queryClient.invalidateQueries({ queryKey: ['all-tasks'] });
            queryClient.invalidateQueries({ queryKey: ['my-date-assignments'] });
            queryClient.invalidateQueries({ queryKey: ['kanban-date-assignments'] });
            closeCreateModal();
            alert('Task created successfully!');
        },
        onError: (err: any) => {
            alert(err.response?.data?.message || 'Failed to create task');
        }
    });

    const updateTaskMutation = useMutation({
        mutationFn: async (data: { id: number; updates: any }) => {
            const res = await axios.put(`/tasks/${data.id}`, data.updates);
            return res.data;
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
            queryClient.invalidateQueries({ queryKey: ['all-tasks'] });
            queryClient.invalidateQueries({ queryKey: ['my-date-assignments'] });
            queryClient.invalidateQueries({ queryKey: ['kanban-date-assignments'] });

            // Keep modal open but switch to view mode with updated data
            setSelectedTask(data);
            setModalMode('view');
            alert('Task updated successfully!');
        },
        onError: (err: any) => {
            alert(err.response?.data?.message || 'Failed to update task');
        }
    });

    const deleteTaskMutation = useMutation({
        mutationFn: async (id: number) => {
            return axios.delete(`/tasks/${id}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
            queryClient.invalidateQueries({ queryKey: ['all-tasks'] });
            queryClient.invalidateQueries({ queryKey: ['my-date-assignments'] });
            queryClient.invalidateQueries({ queryKey: ['kanban-date-assignments'] });
            setSelectedTask(null);
            alert('Task deleted successfully');
        },
        onError: (err: any) => {
            alert(err.response?.data?.message || 'Failed to delete task');
        }
    });

    const openCreateModal = () => {
        setNewTask({
            title: '',
            task_type: 'dev',
            assigned_to: isArchitectOrLead ? '' : String(user?.id),
            requirement: '',
            story_points: 1,
            feature_id: '',
            product_id: '',
            status: 'todo',
            image_urls: []
        });
        setIsCreateModalOpen(true);
    };

    const closeCreateModal = () => {
        setIsCreateModalOpen(false);
        setNewTask({
            title: '',
            task_type: 'dev',
            assigned_to: '',
            requirement: '',
            story_points: 1,
            feature_id: '',
            product_id: '',
            status: 'todo',
            image_urls: []
        });
    };

    const handleProductChange = (productId: string) => {
        setNewTask({ ...newTask, product_id: productId, feature_id: '' });
    };

    const handleCreateTask = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTask.feature_id) {
            alert('Please select a feature');
            return;
        }
        createTaskMutation.mutate(newTask);
    };

    const handleUpdateTask = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedTask) return;

        const taskId = selectedTask.id || selectedTask.task_id;
        if (!taskId) {
            alert('Task ID not found');
            return;
        }

        updateTaskMutation.mutate({
            id: taskId,
            updates: {
                title: selectedTask.title || selectedTask.task_title,
                task_type: selectedTask.task_type || 'dev',
                story_points: selectedTask.story_points || selectedTask.task_story_points || 1,
                status: selectedTask.status || selectedTask.task_status,
                requirement: selectedTask.requirement || selectedTask.task_requirement,
                assigned_to: selectedTask.assigned_to,
                image_urls: selectedTask.image_urls
            }
        });
    };

    const handleImageUpload = async (files: FileList | null, target: 'edit' | 'create') => {
        if (!files || files.length === 0) return;
        setIsUploadingImage(true);
        try {
            const formData = new FormData();
            for (let i = 0; i < files.length; i++) {
                formData.append('images', files[i]);
            }
            const res = await axios.post('/tasks/upload-image', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            const newUrls = res.data.image_urls;
            if (target === 'edit' && selectedTask) {
                const currentUrls = selectedTask.image_urls || [];
                setSelectedTask({ ...selectedTask, image_urls: [...currentUrls, ...newUrls] });
            } else if (target === 'create') {
                const currentUrls = newTask.image_urls || [];
                setNewTask({ ...newTask, image_urls: [...currentUrls, ...newUrls] });
            }
        } catch (err) {
            console.error('Image upload failed:', err);
            alert('Failed to upload images');
        } finally {
            setIsUploadingImage(false);
        }
    };

    const handleRemoveImage = (urlToRemove: string, target: 'edit' | 'create') => {
        if (target === 'edit' && selectedTask) {
            setSelectedTask({
                ...selectedTask,
                image_urls: (selectedTask.image_urls || []).filter((url: string) => url !== urlToRemove)
            });
        } else if (target === 'create') {
            setNewTask({
                ...newTask,
                image_urls: (newTask.image_urls || []).filter((url: string) => url !== urlToRemove)
            });
        }
    };

    const handleDeleteTask = (id: number) => {
        if (window.confirm('Are you sure you want to permanently delete this task?')) {
            deleteTaskMutation.mutate(id);
        }
    };

    // Dashboard stats
    const getDashboardStats = () => {
        if (!allTasks) return { total: 0, byStatus: {}, byEmployee: [], byProduct: [] };

        const byStatus: { [key: string]: number } = {};
        const byEmployeeMap: { [key: string]: { name: string; count: number; points: number } } = {};
        const byProductMap: { [key: string]: { name: string; count: number; points: number } } = {};

        allTasks.forEach((task: any) => {
            // By status
            byStatus[task.status] = (byStatus[task.status] || 0) + 1;

            // By employee
            const empKey = task.assigned_to || 'unassigned';
            if (!byEmployeeMap[empKey]) {
                byEmployeeMap[empKey] = { name: task.assignee_name || 'Unassigned', count: 0, points: 0 };
            }
            byEmployeeMap[empKey].count++;
            byEmployeeMap[empKey].points += task.story_points || 0;

            // By product
            const prodKey = task.product_id;
            if (prodKey) {
                if (!byProductMap[prodKey]) {
                    byProductMap[prodKey] = { name: task.product_name, count: 0, points: 0 };
                }
                byProductMap[prodKey].count++;
                byProductMap[prodKey].points += task.story_points || 0;
            }
        });

        return {
            total: allTasks.length,
            byStatus,
            byEmployee: Object.values(byEmployeeMap).sort((a, b) => b.count - a.count),
            byProduct: Object.values(byProductMap).sort((a, b) => b.count - a.count)
        };
    };

    const stats = getDashboardStats();

    const isLoading = activeTab === 'my-tasks' ? isLoadingMyTasks : isLoadingAllTasks;

    const renderTaskCard = (task: any) => (
        <div key={task.id} className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 flex justify-between items-start">
            <div className="flex-1">
                <div className="text-xs text-gray-500 mb-1">
                    {task.product_name} &gt; {task.feature_name}
                </div>
                <h3 className="text-lg font-bold">{task.title}</h3>
                <p className="text-sm text-gray-600 mt-2">Requirement: {task.requirement}</p>

                {activeTab !== 'my-tasks' && (
                    <div className="text-sm text-gray-600 mt-1">
                        Assigned to: <span className="font-medium">{task.assignee_name || 'Unassigned'}</span>
                    </div>
                )}

                <div className="mt-3 flex items-center space-x-2">
                    <span className={`px-2 py-0.5 rounded text-xs uppercase font-bold tracking-wide 
                        ${task.status === 'todo' ? 'bg-gray-100 text-gray-800' :
                            task.status === 'in_dev' ? 'bg-indigo-100 text-indigo-800' :
                                task.status === 'testing' ? 'bg-blue-100 text-blue-800' :
                                    task.status === 'demo' ? 'bg-purple-100 text-purple-800' :
                                        task.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                        {task.status.replace('_', ' ')}
                    </span>
                    <span className="text-xs text-gray-400 capitalize">{task.task_type}</span>
                    <span className="text-xs text-blue-600 font-medium">{task.story_points} SP</span>
                </div>
            </div>

            <div className="flex items-center gap-2">
                <button
                    onClick={() => {
                        setSelectedTask(task);
                        setModalMode('view');
                    }}
                    className="p-2 text-gray-400 hover:text-accent hover:bg-gray-50 rounded-lg transition-all"
                    title="View Details"
                >
                    <ListTodo size={18} />
                </button>
                {isArchitectOrLead && (
                    <>
                        <button
                            onClick={() => {
                                setSelectedTask(task);
                                setModalMode('edit');
                            }}
                            className="p-2 text-gray-400 hover:text-primary hover:bg-gray-50 rounded-lg transition-all"
                            title="Edit Task"
                        >
                            <Pencil size={18} />
                        </button>
                        <button
                            onClick={() => handleDeleteTask(task.id)}
                            className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                            title="Delete Task"
                        >
                            <Trash2 size={18} />
                        </button>
                    </>
                )}
            </div>
        </div>
    );

    if (isLoading) return <div>Loading tasks...</div>;

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Tasks</h1>
                <button
                    onClick={openCreateModal}
                    className="bg-primary text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-secondary"
                >
                    <Plus size={18} />
                    <span>Create Task</span>
                </button>
            </div>

            {/* Tabs */}
            <div className="flex flex-wrap gap-1 mb-6 border-b border-gray-200">
                <button
                    onClick={() => setActiveTab('kanban')}
                    className={`px-4 py-2 font-medium transition-colors flex items-center space-x-2 ${activeTab === 'kanban'
                        ? 'text-primary border-b-2 border-primary'
                        : 'text-gray-500 hover:text-gray-700'
                        }`}
                >
                    <Columns size={18} />
                    <span>Kanban Board</span>
                </button>

                {isArchitectOrLead && (
                    <>
                        <button
                            onClick={() => setActiveTab('dashboard')}
                            className={`px-4 py-2 font-medium transition-colors flex items-center space-x-2 ${activeTab === 'dashboard'
                                ? 'text-primary border-b-2 border-primary'
                                : 'text-gray-500 hover:text-gray-700'
                                }`}
                        >
                            <BarChart3 size={18} />
                            <span>Dashboard</span>
                        </button>
                    </>
                )}
            </div>


            {/* Dashboard View */}
            {activeTab === 'dashboard' && (
                <div className="space-y-6">
                    {/* Summary Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-6 rounded-lg shadow-lg">
                            <h3 className="text-sm font-medium opacity-90">Total Tasks</h3>
                            <p className="text-3xl font-bold mt-2">{stats.total}</p>
                        </div>
                        <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 text-white p-6 rounded-lg shadow-lg">
                            <h3 className="text-sm font-medium opacity-90">In Development</h3>
                            <p className="text-3xl font-bold mt-2">{stats.byStatus['in_dev'] || 0}</p>
                        </div>
                        <div className="bg-gradient-to-br from-blue-400 to-blue-500 text-white p-6 rounded-lg shadow-lg">
                            <h3 className="text-sm font-medium opacity-90">Testing</h3>
                            <p className="text-3xl font-bold mt-2">{stats.byStatus['testing'] || 0}</p>
                        </div>
                        <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-6 rounded-lg shadow-lg">
                            <h3 className="text-sm font-medium opacity-90">Completed</h3>
                            <p className="text-3xl font-bold mt-2">{stats.byStatus['completed'] || 0}</p>
                        </div>
                    </div>

                    {/* Employee Summary Table */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                        <h3 className="text-lg font-semibold p-4 border-b border-gray-200">Tasks by Employee</h3>
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Employee</th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Tasks</th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Story Points</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {stats.byEmployee.map((emp: any, idx: number) => (
                                    <tr key={idx} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 text-sm font-medium text-gray-900">{emp.name}</td>
                                        <td className="px-6 py-4 text-center text-sm text-gray-900">{emp.count}</td>
                                        <td className="px-6 py-4 text-center text-sm font-bold text-primary">{emp.points}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Product Summary Table */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                        <h3 className="text-lg font-semibold p-4 border-b border-gray-200">Tasks by Product</h3>
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Tasks</th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Story Points</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {stats.byProduct.map((prod: any, idx: number) => (
                                    <tr key={idx} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 text-sm font-medium text-gray-900">{prod.name}</td>
                                        <td className="px-6 py-4 text-center text-sm text-gray-900">{prod.count}</td>
                                        <td className="px-6 py-4 text-center text-sm font-bold text-primary">{prod.points}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Kanban View */}
            {activeTab === 'kanban' && (
                <div className="h-[calc(100vh-250px)]">
                    {/* Filters */}
                    <div className="flex flex-wrap gap-4 mb-4 items-center">
                        {isArchitectOrLead && (
                            <>
                                <select
                                    value={selectedEmployee}
                                    onChange={e => setSelectedEmployee(e.target.value)}
                                    className="border border-gray-300 rounded px-3 py-2 text-sm bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                                >
                                    <option value="">All Employees</option>
                                    {users?.map((u: any) => (
                                        <option key={u.id} value={u.id}>{u.name}</option>
                                    ))}
                                </select>
                                <select
                                    value={selectedProductFilter}
                                    onChange={e => setSelectedProductFilter(e.target.value)}
                                    className="border border-gray-300 rounded px-3 py-2 text-sm bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                                >
                                    <option value="">All Products</option>
                                    {products?.map((p: any) => (
                                        <option key={p.id} value={p.id}>{p.name}</option>
                                    ))}
                                </select>
                            </>
                        )}
                        <div className="flex items-center gap-2 border border-gray-300 rounded px-3 py-1.5 bg-white shadow-sm">
                            <Calendar size={14} className="text-accent" />
                            <input
                                type="date"
                                className="text-sm bg-transparent border-none focus:ring-0 cursor-pointer p-0"
                                value={kanbanDate}
                                onChange={(e) => setKanbanDate(e.target.value)}
                            />
                        </div>
                        <button
                            onClick={() => setKanbanDate(format(addDays(new Date(), -1), 'yyyy-MM-dd'))}
                            className={clsx(
                                "px-3 py-2 text-xs font-semibold rounded-lg transition-all",
                                kanbanDate === format(addDays(new Date(), -1), 'yyyy-MM-dd')
                                    ? "bg-accent text-white"
                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                            )}
                        >
                            Yesterday
                        </button>
                        <button
                            onClick={() => setKanbanDate(format(new Date(), 'yyyy-MM-dd'))}
                            className={clsx(
                                "px-3 py-2 text-xs font-semibold rounded-lg transition-all",
                                kanbanDate === format(new Date(), 'yyyy-MM-dd')
                                    ? "bg-accent text-white"
                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                            )}
                        >
                            Today
                        </button>
                        <button
                            onClick={() => setKanbanDate(format(addDays(new Date(), 1), 'yyyy-MM-dd'))}
                            className={clsx(
                                "px-3 py-2 text-xs font-semibold rounded-lg transition-all",
                                kanbanDate === format(addDays(new Date(), 1), 'yyyy-MM-dd')
                                    ? "bg-accent text-white"
                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                            )}
                        >
                            Tomorrow
                        </button>
                        <button
                            onClick={() => setKanbanDate('')}
                            className={clsx(
                                "px-3 py-2 text-xs font-semibold rounded-lg transition-all",
                                !kanbanDate
                                    ? "bg-accent text-white"
                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                            )}
                        >
                            Show All
                        </button>
                    </div>

                    {kanbanDate && kanbanDateAssignments && kanbanDateAssignments.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-64 text-center">
                            <div className="text-5xl mb-4">📋</div>
                            <p className="text-lg font-semibold text-gray-500">No tasks assigned for this date</p>
                            <p className="text-sm text-gray-400 mt-1">Tasks scheduled via Task Assign will appear here</p>
                        </div>
                    ) : (
                        <TaskKanban
                            tasks={(() => {
                                // When date filter is active, use ONLY tasks from task_assignments for that date
                                if (kanbanDate && kanbanDateAssignments) {
                                    const assignmentTasks = kanbanDateAssignments.map((a: any) => ({
                                        id: a.task_id,
                                        title: a.task_title,
                                        status: a.task_status,
                                        task_type: a.task_type || 'dev',
                                        story_points: a.task_story_points || 0,
                                        assigned_to: a.assigned_to,
                                        assignee_name: a.assignee_name || '',
                                        product_name: a.product_name || '',
                                        feature_name: a.feature_name || '',
                                        requirement: a.requirement || '',
                                        image_urls: a.image_urls || []
                                    }));

                                    // For architect/lead, also apply product filter
                                    if (isArchitectOrLead) {
                                        return assignmentTasks.filter((task: any) => {
                                            const matchProduct = selectedProductFilter ? String(task.product_id) === selectedProductFilter : true;
                                            return matchProduct;
                                        });
                                    }
                                    return assignmentTasks;
                                }

                                // No date filter (Show All) — show all tasks with employee/product filters
                                const baseTasks = isArchitectOrLead
                                    ? (allTasks?.filter((task: any) => {
                                        const matchEmployee = selectedEmployee ? String(task.assigned_to) === selectedEmployee : true;
                                        const matchProduct = selectedProductFilter ? String(task.product_id) === selectedProductFilter : true;
                                        return matchEmployee && matchProduct;
                                    }) || [])
                                    : (myTasks || []);
                                return baseTasks;
                            })()}
                            isLoading={kanbanDate ? false : (isArchitectOrLead ? isLoadingAllTasks : isLoadingMyTasks)}
                            onTaskClick={(task) => {
                                setSelectedTask(task);
                                setModalMode('view');
                            }}
                        />
                    )}
                </div>
            )}

            {/* My Tasks - Date-wise View */}
            {activeTab === 'my-tasks' && (
                <div className="space-y-4">
                    {/* Date Controls */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="flex items-center gap-2">
                                    <Calendar size={18} className="text-accent" />
                                    <span className="font-semibold text-gray-700 text-sm">Tasks for:</span>
                                </div>
                                <div className="flex items-center gap-2 bg-gray-50 rounded-lg p-1">
                                    <button
                                        onClick={() => setSelectedDate(format(addDays(new Date(selectedDate + 'T00:00:00'), -1), 'yyyy-MM-dd'))}
                                        className="p-1.5 hover:bg-white hover:shadow-sm rounded-md transition-all text-gray-500"
                                    >
                                        <ChevronLeft size={16} />
                                    </button>
                                    <input
                                        type="date"
                                        className="font-semibold text-gray-800 bg-transparent border-none focus:ring-0 cursor-pointer text-sm px-2"
                                        value={selectedDate}
                                        onChange={(e) => setSelectedDate(e.target.value)}
                                    />
                                    <button
                                        onClick={() => setSelectedDate(format(addDays(new Date(selectedDate + 'T00:00:00'), 1), 'yyyy-MM-dd'))}
                                        className="p-1.5 hover:bg-white hover:shadow-sm rounded-md transition-all text-gray-500"
                                    >
                                        <ChevronRight size={16} />
                                    </button>
                                </div>
                                <button
                                    onClick={() => setSelectedDate(format(addDays(new Date(), -1), 'yyyy-MM-dd'))}
                                    className={clsx(
                                        "px-3 py-1.5 text-xs font-semibold rounded-lg transition-all",
                                        selectedDate === format(addDays(new Date(), -1), 'yyyy-MM-dd')
                                            ? "bg-accent text-white"
                                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                    )}
                                >
                                    Yesterday
                                </button>
                                <button
                                    onClick={() => setSelectedDate(format(new Date(), 'yyyy-MM-dd'))}
                                    className={clsx(
                                        "px-3 py-1.5 text-xs font-semibold rounded-lg transition-all",
                                        selectedDate === format(new Date(), 'yyyy-MM-dd')
                                            ? "bg-accent text-white"
                                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                    )}
                                >
                                    Today
                                </button>
                                <button
                                    onClick={() => setSelectedDate(format(addDays(new Date(), 1), 'yyyy-MM-dd'))}
                                    className={clsx(
                                        "px-3 py-1.5 text-xs font-semibold rounded-lg transition-all",
                                        selectedDate === format(addDays(new Date(), 1), 'yyyy-MM-dd')
                                            ? "bg-accent text-white"
                                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                    )}
                                >
                                    Tomorrow
                                </button>
                            </div>
                            {myDateAssignments && myDateAssignments.length > 0 && (
                                <div className="flex items-center gap-3">
                                    <span className="text-xs text-gray-400 uppercase tracking-wider font-bold">Total:</span>
                                    <span className="text-sm font-bold text-accent">
                                        {myDateAssignments.reduce((sum: number, a: any) => sum + (a.story_points || a.task_story_points || 0), 0)} SP
                                    </span>
                                    <span className="text-xs text-gray-400">•</span>
                                    <span className="text-sm font-semibold text-gray-600">
                                        {myDateAssignments.length} {myDateAssignments.length === 1 ? 'task' : 'tasks'}
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Date-wise Task List */}
                    {isLoadingDateAssignments ? (
                        <div className="bg-white p-8 rounded-xl shadow-sm text-center text-gray-400">Loading tasks...</div>
                    ) : (!myDateAssignments || myDateAssignments.length === 0) ? (
                        <div className="bg-white p-10 rounded-xl shadow-sm border border-gray-100 text-center">
                            <Calendar size={40} className="mx-auto text-gray-300 mb-3" />
                            <p className="text-gray-500 font-medium">No tasks assigned for this date</p>
                            <p className="text-gray-400 text-sm mt-1">Tasks assigned via Task Assign will appear here</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {myDateAssignments.map((assignment: any) => (
                                <div key={assignment.assignment_id} className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                                    <div className="flex justify-between items-start">
                                        <div className="flex-1">
                                            <div className="text-xs text-gray-400 mb-1">
                                                {assignment.product_name} &gt; {assignment.feature_name}
                                            </div>
                                            <h3 className="text-base font-bold text-gray-800">{assignment.title}</h3>
                                            {assignment.requirement && (
                                                <p className="text-sm text-gray-500 mt-1.5 line-clamp-2">{assignment.requirement}</p>
                                            )}
                                            <div className="mt-3 flex items-center gap-2">
                                                <span className={clsx(
                                                    "px-2 py-0.5 rounded text-xs uppercase font-bold tracking-wide",
                                                    assignment.status === 'todo' ? 'bg-gray-100 text-gray-800' :
                                                        assignment.status === 'in_dev' ? 'bg-indigo-100 text-indigo-800' :
                                                            assignment.status === 'testing' ? 'bg-blue-100 text-blue-800' :
                                                                assignment.status === 'demo' ? 'bg-purple-100 text-purple-800' :
                                                                    assignment.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                                                )}>
                                                    {(assignment.status || 'todo').replace('_', ' ')}
                                                </span>
                                                <span className="text-xs text-gray-400 capitalize">{assignment.task_type}</span>
                                                <span className="text-xs text-accent font-bold">{assignment.task_story_points || assignment.story_points} SP</span>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 ml-4">
                                            <button
                                                onClick={() => {
                                                    setSelectedTask(assignment);
                                                    setModalMode('view');
                                                }}
                                                className="p-2 text-white bg-accent/80 hover:bg-accent rounded-lg transition-all"
                                                title="Details"
                                            >
                                                <ListTodo size={16} />
                                            </button>
                                            {isArchitectOrLead && (
                                                <button
                                                    onClick={() => {
                                                        setSelectedTask({
                                                            ...assignment,
                                                            id: assignment.task_id,
                                                            title: assignment.title || assignment.task_title,
                                                            story_points: assignment.task_story_points || assignment.story_points,
                                                            status: assignment.task_status || assignment.status,
                                                            image_urls: assignment.image_urls || []
                                                        });
                                                        setModalMode('edit');
                                                    }}
                                                    className="p-2 text-white bg-primary/80 hover:bg-primary rounded-lg transition-all"
                                                    title="Edit"
                                                >
                                                    <Pencil size={16} />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Also show all my tasks below */}
                    {myTasks && myTasks.length > 0 && (
                        <div className="mt-6">
                            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-3">All My Active Tasks</h3>
                            <div className="space-y-3">
                                {myTasks.map((task: any) => renderTaskCard(task))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Create Task Modal */}
            {isCreateModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white p-6 rounded-lg w-full max-w-lg max-h-[90vh] overflow-y-auto">
                        <h2 className="text-xl font-bold mb-4">Create New Task</h2>
                        <form onSubmit={handleCreateTask}>
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Product *</label>
                                <select
                                    className="w-full border p-2 rounded"
                                    value={newTask.product_id}
                                    onChange={e => handleProductChange(e.target.value)}
                                    required
                                >
                                    <option value="">Select a product...</option>
                                    {products?.map((product: any) => (
                                        <option key={product.id} value={product.id}>
                                            {product.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Feature *</label>
                                <select
                                    className="w-full border p-2 rounded"
                                    value={newTask.feature_id}
                                    onChange={e => setNewTask({ ...newTask, feature_id: e.target.value })}
                                    required
                                    disabled={!newTask.product_id}
                                >
                                    <option value="">
                                        {newTask.product_id ? 'Select a feature...' : 'Select a product first'}
                                    </option>
                                    {features?.map((feature: any) => (
                                        <option key={feature.id} value={feature.id}>
                                            {feature.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
                                <input
                                    type="text"
                                    className="w-full border p-2 rounded"
                                    placeholder="Task title"
                                    value={newTask.title}
                                    onChange={e => setNewTask({ ...newTask, title: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4 mb-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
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
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Story Points</label>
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
                            </div>

                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Assign To {!isArchitectOrLead && <span className="text-gray-400">(auto-assigned to you)</span>}
                                </label>
                                {isArchitectOrLead ? (
                                    <select
                                        className="w-full border p-2 rounded"
                                        value={newTask.assigned_to}
                                        onChange={e => setNewTask({ ...newTask, assigned_to: e.target.value })}
                                    >
                                        <option value="">Unassigned</option>
                                        {users?.map((u: any) => (
                                            <option key={u.id} value={u.id}>
                                                {u.name} ({u.role})
                                            </option>
                                        ))}
                                    </select>
                                ) : (
                                    <input
                                        type="text"
                                        className="w-full border p-2 rounded bg-gray-100"
                                        value={user?.name || ''}
                                        disabled
                                    />
                                )}
                            </div>

                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                                <select
                                    className="w-full border p-2 rounded"
                                    value={newTask.status}
                                    onChange={e => setNewTask({ ...newTask, status: e.target.value })}
                                >
                                    <option value="todo">To Do</option>
                                    <option value="in_dev">In Dev</option>
                                    <option value="testing">Testing</option>
                                    <option value="demo">In Demo</option>
                                    <option value="completed">Completed</option>
                                </select>
                            </div>

                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Requirement Description</label>
                                <textarea
                                    className="w-full border p-2 rounded"
                                    placeholder="Describe the task requirement..."
                                    rows={3}
                                    value={newTask.requirement}
                                    onChange={e => setNewTask({ ...newTask, requirement: e.target.value })}
                                />
                            </div>

                            {/* Image Upload for Create */}
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Reference Images (optional)</label>
                                <div className="grid grid-cols-2 gap-2 mb-2">
                                    {newTask.image_urls.map((url, index) => (
                                        <div key={index} className="relative rounded-lg border border-gray-200 overflow-hidden">
                                            <img src={url} alt={`Preview ${index}`} className="w-full h-24 object-cover bg-gray-50" />
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveImage(url, 'create')}
                                                className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 shadow-md"
                                            >
                                                <X size={12} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                                <div
                                    onClick={() => createFileInputRef.current?.click()}
                                    className="border-2 border-dashed border-gray-300 rounded-lg p-3 text-center cursor-pointer hover:border-primary hover:bg-primary/5 transition-all"
                                >
                                    {isUploadingImage ? (
                                        <p className="text-sm text-gray-500">Uploading...</p>
                                    ) : (
                                        <>
                                            <Upload size={18} className="mx-auto text-gray-400 mb-1" />
                                            <p className="text-xs text-gray-500">Click to attach reference images</p>
                                        </>
                                    )}
                                </div>
                                <input
                                    ref={createFileInputRef}
                                    type="file"
                                    multiple
                                    accept="image/jpeg,image/png,image/gif,image/webp"
                                    className="hidden"
                                    onChange={(e) => {
                                        handleImageUpload(e.target.files, 'create');
                                        e.target.value = '';
                                    }}
                                />
                            </div>

                            <div className="flex justify-end space-x-3 mt-6">
                                <button
                                    type="button"
                                    onClick={closeCreateModal}
                                    className="px-4 py-2 text-gray-600 hover:text-gray-800"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-primary text-white rounded hover:bg-secondary"
                                    disabled={createTaskMutation.isPending}
                                >
                                    {createTaskMutation.isPending ? 'Creating...' : 'Create Task'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Task Details & Edit Modal */}
            {selectedTask && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                        {modalMode === 'view' ? (
                            <>
                                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                                    <div>
                                        <h2 className="text-xl font-bold text-gray-800">Task Details</h2>
                                        <div className="flex items-center gap-3 mt-0.5">
                                            <p className="text-xs font-medium text-gray-500">
                                                {selectedTask.product_name || 'Project'} <span className="mx-1 text-gray-300">/</span> {selectedTask.feature_name || 'Task'}
                                            </p>
                                            {isArchitectOrLead && (
                                                <button
                                                    onClick={() => setModalMode('edit')}
                                                    className="flex items-center gap-1 text-[10px] font-bold text-primary uppercase tracking-widest hover:underline"
                                                >
                                                    <Pencil size={10} /> Edit Task
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => setSelectedTask(null)}
                                        className="text-gray-400 hover:text-gray-600 transition-colors p-1"
                                    >
                                        <Plus className="rotate-45" size={24} />
                                    </button>
                                </div>

                                <div className="p-0 overflow-y-auto max-h-[calc(90vh-80px)]">
                                    <div className="p-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
                                        {/* Left Side: Task Info */}
                                        <div className="space-y-6">
                                            <div>
                                                <label className="block text-[10px] font-bold text-indigo-500 uppercase tracking-[0.2em] mb-2">Task Title</label>
                                                <h3 className="text-lg font-bold text-gray-900 leading-tight">{selectedTask.title || selectedTask.task_title}</h3>
                                            </div>

                                            <div className="grid grid-cols-2 gap-6">
                                                <div>
                                                    <label className="block text-[10px] font-bold text-indigo-500 uppercase tracking-[0.2em] mb-2">Type</label>
                                                    <span className={clsx(
                                                        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize",
                                                        (selectedTask.task_type || 'dev') === 'bug' ? "bg-red-100 text-red-700" :
                                                            (selectedTask.task_type || 'dev') === 'dev' ? "bg-blue-100 text-blue-700" :
                                                                "bg-gray-100 text-gray-700"
                                                    )}>
                                                        {selectedTask.task_type || 'dev'}
                                                    </span>
                                                </div>
                                                <div>
                                                    <label className="block text-[10px] font-bold text-indigo-500 uppercase tracking-[0.2em] mb-2">Story Points</label>
                                                    <p className="text-sm font-bold text-gray-900">{selectedTask.story_points || selectedTask.task_story_points} SP</p>
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-[10px] font-bold text-indigo-500 uppercase tracking-[0.2em] mb-2">Requirement Description</label>
                                                <div className="bg-gray-50 rounded-xl p-4 border border-gray-100 min-h-[120px]">
                                                    <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">
                                                        {selectedTask.requirement || selectedTask.task_requirement || <span className="italic text-gray-400">No additional description provided.</span>}
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Reference Images */}
                                            {selectedTask.image_urls && selectedTask.image_urls.length > 0 && (
                                                <div>
                                                    <label className="block text-[10px] font-bold text-indigo-500 uppercase tracking-[0.2em] mb-2">Reference Images</label>
                                                    <div className="grid grid-cols-2 gap-3">
                                                        {selectedTask.image_urls.map((url: string, index: number) => (
                                                            <div
                                                                key={index}
                                                                className="rounded-xl border border-gray-200 overflow-hidden cursor-pointer hover:shadow-lg transition-shadow bg-gray-50"
                                                                onClick={() => setLightboxImage(url)}
                                                            >
                                                                <img
                                                                    src={url}
                                                                    alt={`Reference ${index + 1}`}
                                                                    className="w-full h-32 object-cover"
                                                                />
                                                            </div>
                                                        ))}
                                                    </div>
                                                    <div className="mt-2 text-[10px] text-gray-400 text-center font-medium">
                                                        Click any image to view full size
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {/* Right Side: Doubts & Communication */}
                                        <div className="bg-amber-50/30 rounded-2xl p-6 border border-amber-100/50">
                                            <h4 className="flex items-center gap-2 text-sm font-bold text-amber-800 uppercase tracking-widest mb-4">
                                                Doubts & Discussion
                                            </h4>

                                            <RaiseDoubtButton
                                                entityType="task"
                                                entityId={selectedTask.id || selectedTask.task_id}
                                                entityName={selectedTask.title || selectedTask.task_title}
                                                autoOpen={false}
                                                onClose={() => { }} // Keep modal open
                                            />

                                            <div className="mt-6 space-y-4">
                                                <h5 className="text-[10px] font-bold text-amber-600/70 uppercase tracking-widest">Recent Activity</h5>
                                                <div className="max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                                                    <DoubtsList
                                                        entityType="task"
                                                        entityId={selectedTask.id || selectedTask.task_id}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-6 border-t border-gray-100 bg-gray-50/50 flex justify-end">
                                        <button
                                            onClick={() => setSelectedTask(null)}
                                            className="px-6 py-2.5 bg-gray-900 text-white rounded-xl font-bold text-sm hover:bg-black transition-all shadow-md shadow-gray-200"
                                        >
                                            Close
                                        </button>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-indigo-50/30">
                                    <div>
                                        <h2 className="text-xl font-bold text-gray-800">Edit Task</h2>
                                        <button
                                            onClick={() => setModalMode('view')}
                                            className="text-[10px] font-bold text-primary uppercase tracking-widest hover:underline mt-0.5"
                                        >
                                            Back to Details
                                        </button>
                                    </div>
                                    <button
                                        onClick={() => setSelectedTask(null)}
                                        className="text-gray-400 hover:text-gray-600 transition-colors p-1"
                                    >
                                        <Plus className="rotate-45" size={24} />
                                    </button>
                                </div>
                                <form onSubmit={handleUpdateTask} className="p-8 space-y-6">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Task Title</label>
                                        <input
                                            type="text"
                                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                            value={selectedTask.title || selectedTask.task_title || ''}
                                            onChange={e => setSelectedTask({ ...selectedTask, title: e.target.value })}
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Description / Requirement</label>
                                        <textarea
                                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all min-h-[120px] resize-none"
                                            value={selectedTask.requirement || selectedTask.task_requirement || ''}
                                            onChange={e => setSelectedTask({ ...selectedTask, requirement: e.target.value })}
                                            placeholder="Add task details here..."
                                        />
                                    </div>

                                    {/* Image Upload for Edit */}
                                    <div>
                                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Reference Images</label>
                                        <div className="grid grid-cols-3 gap-2 mb-3">
                                            {selectedTask.image_urls && selectedTask.image_urls.map((url: string, index: number) => (
                                                <div key={index} className="relative rounded-xl border border-gray-200 overflow-hidden group">
                                                    <img src={url} alt={`Task ref ${index}`} className="w-full h-20 object-cover bg-gray-50" />
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveImage(url, 'edit')}
                                                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors shadow-lg opacity-0 group-hover:opacity-100"
                                                    >
                                                        <X size={10} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                        <div
                                            onClick={() => fileInputRef.current?.click()}
                                            className="border-2 border-dashed border-gray-300 rounded-xl p-4 text-center cursor-pointer hover:border-primary hover:bg-primary/5 transition-all"
                                        >
                                            {isUploadingImage ? (
                                                <p className="text-sm text-gray-500">Uploading...</p>
                                            ) : (
                                                <>
                                                    <Upload size={20} className="mx-auto text-gray-400 mb-1" />
                                                    <p className="text-xs text-gray-500">Click to upload more images</p>
                                                    <p className="text-[10px] text-gray-400 mt-0.5">JPEG, PNG, GIF, WEBP (max 5MB each)</p>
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
                                                handleImageUpload(e.target.files, 'edit');
                                                e.target.value = '';
                                            }}
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">Type</label>
                                            <select
                                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                                value={selectedTask.task_type || 'dev'}
                                                onChange={e => setSelectedTask({ ...selectedTask, task_type: e.target.value })}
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
                                                value={selectedTask.story_points || selectedTask.task_story_points || 1}
                                                onChange={e => setSelectedTask({ ...selectedTask, story_points: parseInt(e.target.value) })}
                                            >
                                                {[1, 2, 3, 5, 8, 13].map(sp => (
                                                    <option key={sp} value={sp}>{sp} SP</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <button
                                            type="button"
                                            onClick={() => setModalMode('view')}
                                            className="px-6 py-3 border border-gray-200 text-gray-600 rounded-xl font-bold text-sm hover:bg-gray-50 transition-all uppercase tracking-widest"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={updateTaskMutation.isPending}
                                            className="px-6 py-3 bg-primary text-white rounded-xl font-bold text-sm hover:bg-secondary shadow-lg shadow-primary/20 transition-all uppercase tracking-widest"
                                        >
                                            {updateTaskMutation.isPending ? 'Saving...' : 'Save Changes'}
                                        </button>
                                    </div>
                                </form>
                            </>
                        )}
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

export default Tasks;
