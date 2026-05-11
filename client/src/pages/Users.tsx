import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '../api/axios';
import { Plus, Users as UsersIcon, UserCircle } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const Users = () => {
    const { user: currentUser } = useAuth();
    const queryClient = useQueryClient();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<any>(null); // Track user being edited
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        role: 'architect'
    });
    const [error, setError] = useState('');

    const { data: users, isLoading } = useQuery({
        queryKey: ['users'],
        queryFn: async () => {
            const res = await axios.get('/users');
            return res.data;
        }
    });

    const createUserMutation = useMutation({
        mutationFn: (data: any) => axios.post('/users', data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['users'] });
            closeModal();
        },
        onError: (err: any) => {
            setError(err.response?.data?.message || 'Failed to create user');
        }
    });

    const updateUserMutation = useMutation({
        mutationFn: (data: any) => axios.put(`/users/${editingUser.id}`, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['users'] });
            closeModal();
        },
        onError: (err: any) => {
            setError(err.response?.data?.message || 'Failed to update user');
        }
    });

    const openCreateModal = () => {
        setEditingUser(null);
        setFormData({ name: '', email: '', password: '', role: 'architect' });
        setError('');
        setIsModalOpen(true);
    };

    const openEditModal = (user: any) => {
        setEditingUser(user);
        setFormData({
            name: user.name,
            email: user.email,
            password: '', // Don't pre-fill password
            role: user.role
        });
        setError('');
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingUser(null);
        setFormData({ name: '', email: '', password: '', role: 'architect' });
        setError('');
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingUser) {
            // Update
            const dataToUpdate: any = {
                name: formData.name,
                email: formData.email,
                role: formData.role
            };
            if (formData.password) {
                dataToUpdate.password = formData.password;
            }
            updateUserMutation.mutate(dataToUpdate);
        } else {
            // Create
            createUserMutation.mutate(formData);
        }
    };

    const getRoleBadgeColor = (role: string) => {
        switch (role) {
            case 'architect': return 'bg-purple-100 text-purple-700 border border-purple-200';
            case 'lead': return 'bg-blue-100 text-blue-700 border border-blue-200';
            case 'developer': return 'bg-emerald-100 text-emerald-700 border border-emerald-200';
            case 'client': return 'bg-orange-100 text-orange-700 border border-orange-200';
            case 'tester': return 'bg-amber-100 text-amber-700 border border-amber-200';
            default: return 'bg-gray-100 text-gray-700 border border-gray-200';
        }
    };

    if (isLoading) return <div>Loading...</div>;

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center space-x-3">
                    <UsersIcon size={28} className="text-primary" />
                    <h1 className="text-2xl font-bold">Team Members</h1>
                </div>
                {['architect', 'lead', 'developer', 'tester'].includes(currentUser?.role || '') && (
                    <button
                        onClick={openCreateModal}
                        className="bg-primary text-white px-4 py-2 rounded flex items-center space-x-2 hover:bg-secondary"
                    >
                        <Plus size={18} />
                        <span>Add User</span>
                    </button>
                )}
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {users?.map((user: any) => (
                    <div key={user.id} className="relative bg-white p-5 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all group">
                        <div className="flex items-start space-x-4">
                            <div className="flex-shrink-0 w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center border border-indigo-100 text-indigo-500 group-hover:scale-110 transition-transform duration-300">
                                <UserCircle size={36} className="text-indigo-400" />
                            </div>
                            <div className="flex-1 min-w-0 pr-8">
                                <h3 className="font-bold text-gray-900 truncate">{user.name}</h3>
                                <p className="text-sm text-gray-500 truncate mb-2">{user.email}</p>
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${getRoleBadgeColor(user.role)}`}>
                                    {user.role}
                                </span>
                            </div>
                        </div>

                        {['architect', 'lead', 'developer', 'tester'].includes(currentUser?.role || '') && (
                            <button
                                onClick={() => openEditModal(user)}
                                className="absolute top-4 right-4 text-indigo-600 hover:text-indigo-800 text-xs font-bold uppercase tracking-tight opacity-0 group-hover:opacity-100 transition-opacity bg-indigo-50 px-2 py-1 rounded-md"
                            >
                                Edit
                            </button>
                        )}
                    </div>
                ))}
            </div>

            {/* Create/Edit User Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white p-6 rounded-lg w-full max-w-md">
                        <h2 className="text-lg font-bold mb-4">
                            {editingUser ? 'Edit User' : 'Add New User'}
                        </h2>
                        {error && (
                            <div className="mb-4 p-3 bg-red-50 text-red-700 rounded text-sm">
                                {error}
                            </div>
                        )}
                        <form onSubmit={handleSubmit}>
                            <div className="mb-3">
                                <label className="block text-sm font-medium mb-1">Name</label>
                                <input
                                    className="w-full border p-2 rounded"
                                    placeholder="Full Name"
                                    value={formData.name}
                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="mb-3">
                                <label className="block text-sm font-medium mb-1">Email</label>
                                <input
                                    type="email"
                                    className="w-full border p-2 rounded"
                                    placeholder="email@example.com"
                                    value={formData.email}
                                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="mb-3">
                                <label className="block text-sm font-medium mb-1">
                                    Password {editingUser && <span className="text-gray-400 font-normal">(leave blank to keep current)</span>}
                                </label>
                                <input
                                    type="password"
                                    className="w-full border p-2 rounded"
                                    placeholder={editingUser ? "New Password" : "Password"}
                                    value={formData.password}
                                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                                    required={!editingUser}
                                />
                            </div>
                            <div className="mb-4">
                                <label className="block text-sm font-medium mb-1">Role</label>
                                <select
                                    className="w-full border p-2 rounded"
                                    value={formData.role}
                                    onChange={e => setFormData({ ...formData, role: e.target.value })}
                                >
                                    <option value="developer">Developer</option>
                                    <option value="lead">Team Lead</option>
                                    <option value="client">Client</option>
                                    <option value="architect">Architect</option>
                                    <option value="tester">Tester</option>
                                </select>
                            </div>
                            <div className="flex justify-end space-x-3">
                                <button type="button" onClick={closeModal} className="text-gray-600">Cancel</button>
                                <button
                                    type="submit"
                                    className="bg-primary text-white px-4 py-2 rounded"
                                    disabled={createUserMutation.isPending || updateUserMutation.isPending}
                                >
                                    {editingUser ? 'Update User' : 'Create User'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Users;
