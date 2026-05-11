import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { Plus, ChevronRight, Box, Pencil, Trash2 } from 'lucide-react';

const ProductDetail = () => {
    const { id } = useParams();
    const queryClient = useQueryClient();
    const [isModuleModalOpen, setIsModuleModalOpen] = useState(false);
    const [isFeatureModalOpen, setIsFeatureModalOpen] = useState(false);
    const { user } = useAuth();
    const isArchitectOrLead = ['architect', 'lead'].includes(user?.role || '');
    const [isEditMode, setIsEditMode] = useState(false);
    const [editingModuleId, setEditingModuleId] = useState<string | null>(null);
    const [editingFeatureId, setEditingFeatureId] = useState<string | null>(null);

    const [moduleFormData, setModuleFormData] = useState({ name: '', description: '' });
    const [featureFormData, setFeatureFormData] = useState({
        name: '',
        business_goal: '',
        requires_client_demo: false,
        module_id: '',
        status: 'todo'
    });

    // Fetch Product Details
    const { data: product, isLoading: isProductLoading } = useQuery({
        queryKey: ['product', id],
        queryFn: async () => {
            const res = await axios.get(`/products/${id}`);
            return res.data;
        }
    });

    // Fetch Modules
    const { data: modules } = useQuery({
        queryKey: ['modules', id],
        queryFn: async () => {
            const res = await axios.get(`/products/${id}/modules`);
            return res.data;
        }
    });

    // Fetch Features
    const { data: features } = useQuery({
        queryKey: ['features', id],
        queryFn: async () => {
            const res = await axios.get(`/products/${id}/features`);
            return res.data;
        }
    });

    const createModuleMutation = useMutation({
        mutationFn: (newModule: any) => axios.post('/modules', { ...newModule, product_id: id }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['modules', id] });
            closeModuleModal();
        }
    });

    const updateModuleMutation = useMutation({
        mutationFn: ({ id, data }: { id: string; data: any }) => axios.put(`/modules/${id}`, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['modules', id] });
            closeModuleModal();
        }
    });

    const deleteModuleMutation = useMutation({
        mutationFn: (moduleId: string) => axios.delete(`/modules/${moduleId}`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['modules', id] });
            queryClient.invalidateQueries({ queryKey: ['features', id] });
        }
    });

    const createFeatureMutation = useMutation({
        mutationFn: (newFeature: any) => axios.post('/features', {
            ...newFeature,
            product_id: id,
            module_id: newFeature.module_id || null
        }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['features', id] });
            closeFeatureModal();
        }
    });

    const updateFeatureMutation = useMutation({
        mutationFn: ({ id, data }: { id: string; data: any }) => axios.put(`/features/${id}`, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['features', id] });
            closeFeatureModal();
        }
    });

    const deleteFeatureMutation = useMutation({
        mutationFn: (featureId: string) => axios.delete(`/features/${featureId}`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['features', id] });
        }
    });

    const openCreateModuleModal = () => {
        setIsEditMode(false);
        setEditingModuleId(null);
        setModuleFormData({ name: '', description: '' });
        setIsModuleModalOpen(true);
    };

    const openEditModuleModal = (module: any) => {
        setIsEditMode(true);
        setEditingModuleId(module.id);
        setModuleFormData({ name: module.name, description: module.description || '' });
        setIsModuleModalOpen(true);
    };

    const closeModuleModal = () => {
        setIsModuleModalOpen(false);
        setIsEditMode(false);
        setEditingModuleId(null);
        setModuleFormData({ name: '', description: '' });
    };

    const openCreateFeatureModal = () => {
        setIsEditMode(false);
        setEditingFeatureId(null);
        setFeatureFormData({
            name: '',
            business_goal: '',
            requires_client_demo: false,
            module_id: '',
            status: 'todo'
        });
        setIsFeatureModalOpen(true);
    };

    const openEditFeatureModal = (feature: any) => {
        setIsEditMode(true);
        setEditingFeatureId(feature.id);
        setFeatureFormData({
            name: feature.name,
            business_goal: feature.business_goal || '',
            requires_client_demo: feature.requires_client_demo || false,
            module_id: feature.module_id || '',
            status: feature.status || 'todo'
        });
        setIsFeatureModalOpen(true);
    };

    const closeFeatureModal = () => {
        setIsFeatureModalOpen(false);
        setIsEditMode(false);
        setEditingFeatureId(null);
        setFeatureFormData({
            name: '',
            business_goal: '',
            requires_client_demo: false,
            module_id: '',
            status: 'todo'
        });
    };

    const handleDeleteModule = (moduleId: string, name: string) => {
        if (window.confirm(`Are you sure you want to delete module "${name}"? All associated features will be unassigned.`)) {
            deleteModuleMutation.mutate(moduleId);
        }
    };

    const handleDeleteFeature = (featureId: string, name: string) => {
        if (window.confirm(`Are you sure you want to delete feature "${name}"?`)) {
            deleteFeatureMutation.mutate(featureId);
        }
    };

    if (isProductLoading) return <div className="p-8">Loading product details...</div>;
    if (!product) return <div className="p-8 text-red-500">Product not found</div>;

    return (
        <div className="p-6">
            {/* Breadcrumbs */}
            <div className="flex items-center space-x-2 text-sm text-gray-500 mb-4">
                <Link to="/products" className="hover:text-primary">Products</Link>
                <ChevronRight size={14} />
                <span className="text-gray-900 font-medium">{product.name}</span>
            </div>

            {/* Product Header */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
                <div className="flex justify-between items-start mb-4">
                    <div>
                        <div className="flex items-center space-x-3 mb-2">
                            <h1 className="text-3xl font-bold text-gray-900">{product.name}</h1>
                            <span className={`text-xs px-2 py-1 rounded-full ${product.category === 'platform_base' ? 'bg-blue-100 text-blue-800' :
                                product.category === 'platform_custom' ? 'bg-purple-100 text-purple-800' :
                                    'bg-green-100 text-green-800'
                                }`}>
                                {(product.category || 'saas_standard').replace('_', ' ')}
                            </span>
                        </div>
                        <p className="text-gray-600 text-lg">{product.description}</p>
                    </div>
                    <div className="text-right">
                        <span className="block text-sm text-gray-500 mb-1">Status</span>
                        <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-bold uppercase">
                            {product.status}
                        </span>
                    </div>
                </div>
                <div className="flex space-x-6 text-sm text-gray-500 border-t pt-4">
                    {product.client_name && (
                        <div>
                            <span className="font-medium text-gray-700">Client:</span> {product.client_name}
                        </div>
                    )}
                    {product.start_date && (
                        <div>
                            <span className="font-medium text-gray-700">Start Date:</span> {new Date(product.start_date).toLocaleDateString()}
                        </div>
                    )}
                </div>
            </div>

            <div className="space-y-6">
                <div className="flex justify-between items-center bg-white p-4 rounded-lg shadow-sm border border-gray-200">
                    <h2 className="text-xl font-bold flex items-center space-x-2">
                        <Box size={24} className="text-primary" />
                        <span>Modules & Features</span>
                    </h2>
                    {isArchitectOrLead && (
                        <div className="flex space-x-3">
                            <button
                                onClick={openCreateModuleModal}
                                className="bg-white text-primary border border-primary px-3 py-1.5 rounded flex items-center space-x-2 hover:bg-gray-50 transition-colors"
                            >
                                <Plus size={18} />
                                <span>New Module</span>
                            </button>
                            <button
                                onClick={openCreateFeatureModal}
                                className="bg-primary text-white px-3 py-1.5 rounded flex items-center space-x-2 hover:bg-secondary transition-colors"
                            >
                                <Plus size={18} />
                                <span>New Feature</span>
                            </button>
                        </div>
                    )}
                </div>

                <div className="space-y-4">
                    {modules?.map((m: any) => {
                        const moduleFeatures = features?.filter((f: any) => f.module_id === m.id) || [];
                        return (
                            <div key={m.id} className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
                                <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 flex justify-between items-center">
                                    <div className="flex-1">
                                        <div className="flex items-center space-x-3">
                                            <h3 className="text-lg font-bold text-gray-900">{m.name}</h3>
                                            {isArchitectOrLead && (
                                                <div className="flex items-center space-x-2">
                                                    <button onClick={() => openEditModuleModal(m)} className="p-1 px-2 border border-gray-200 rounded text-gray-400 hover:text-primary hover:border-primary transition-colors bg-white shadow-sm" title="Edit Module">
                                                        <Pencil size={14} />
                                                    </button>
                                                    <button onClick={() => handleDeleteModule(m.id, m.name)} className="p-1 px-2 border border-gray-200 rounded text-gray-400 hover:text-red-500 hover:border-red-500 transition-colors bg-white shadow-sm" title="Delete Module">
                                                        <Trash2 size={14} />
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                        <p className="text-sm text-gray-500">{m.description}</p>
                                    </div>
                                    <span className="text-xs bg-gray-200 text-gray-700 px-2 py-1 rounded-full font-medium">
                                        {moduleFeatures.length} Features
                                    </span>
                                </div>
                                <div className="p-4 bg-white grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {moduleFeatures.length === 0 ? (
                                        <div className="col-span-full py-6 text-center text-gray-400 text-sm italic">
                                            No features added to this module yet.
                                        </div>
                                    ) : (
                                        moduleFeatures.map((f: any) => (
                                            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 hover:border-primary transition-all group block shadow-sm hover:shadow-md relative">
                                                <div className="flex justify-between items-start mb-2">
                                                    <Link to={`/features/${f.id}`} className="font-bold text-gray-900 group-hover:text-primary transition-colors flex-1">{f.name}</Link>
                                                    <div className="flex items-center space-x-1">
                                                        <span className={`text-[10px] px-1.5 py-0.5 rounded uppercase font-bold 
                                                            ${f.status === 'completed' ? 'bg-green-100 text-green-800' :
                                                                f.status === 'testing' ? 'bg-amber-100 text-amber-800' :
                                                                    f.status === 'in_dev' ? 'bg-indigo-100 text-indigo-800' :
                                                                        f.status === 'demo' ? 'bg-purple-100 text-purple-800' :
                                                                            'bg-gray-100 text-gray-800'
                                                            }`}>
                                                            {(f.status || 'planned').replace('_', ' ')}
                                                        </span>
                                                        {isArchitectOrLead && (
                                                            <div className="flex items-center space-x-1 ml-2">
                                                                <button onClick={(e) => { e.preventDefault(); openEditFeatureModal(f); }} className="p-1 px-1.5 border border-gray-100 rounded text-gray-300 hover:text-primary hover:border-primary transition-colors bg-white shadow-sm">
                                                                    <Pencil size={12} />
                                                                </button>
                                                                <button onClick={(e) => { e.preventDefault(); handleDeleteFeature(f.id, f.name); }} className="p-1 px-1.5 border border-gray-100 rounded text-gray-300 hover:text-red-500 hover:border-red-500 transition-colors bg-white shadow-sm">
                                                                    <Trash2 size={12} />
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                                <p className="text-sm text-gray-600 line-clamp-2">{f.business_goal}</p>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        );
                    })}

                    {/* Features with no module */}
                    {features?.some((f: any) => !f.module_id) && (
                        <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden border-dashed">
                            <div className="bg-gray-50/50 px-6 py-4 border-b border-gray-200 flex justify-between items-center">
                                <div>
                                    <h3 className="text-lg font-bold text-gray-500 italic">Unassigned Features</h3>
                                    <p className="text-sm text-gray-400">Features not linked to any module</p>
                                </div>
                            </div>
                            <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                {features.filter((f: any) => !f.module_id).map((f: any) => (
                                    <div key={f.id} className="bg-gray-50 p-4 rounded-lg border border-gray-200 hover:border-primary transition-all group block shadow-sm hover:shadow-md relative">
                                        <div className="flex justify-between items-start mb-2">
                                            <Link to={`/features/${f.id}`} className="font-bold text-gray-900 group-hover:text-primary transition-colors flex-1">{f.name}</Link>
                                            <div className="flex items-center space-x-1">
                                                <span className={`text-[10px] px-1.5 py-0.5 rounded uppercase font-bold 
                                                    ${f.status === 'completed' ? 'bg-green-100 text-green-800' :
                                                        f.status === 'testing' ? 'bg-amber-100 text-amber-800' :
                                                            f.status === 'in_dev' ? 'bg-indigo-100 text-indigo-800' :
                                                                f.status === 'demo' ? 'bg-purple-100 text-purple-800' :
                                                                    'bg-gray-100 text-gray-800'
                                                    }`}>
                                                    {(f.status || 'planned').replace('_', ' ')}
                                                </span>
                                                {isArchitectOrLead && (
                                                    <div className="flex items-center space-x-1 ml-2">
                                                        <button onClick={(e) => { e.preventDefault(); openEditFeatureModal(f); }} className="p-1 px-1.5 border border-gray-100 rounded text-gray-300 hover:text-primary hover:border-primary transition-colors bg-white shadow-sm">
                                                            <Pencil size={12} />
                                                        </button>
                                                        <button onClick={(e) => { e.preventDefault(); handleDeleteFeature(f.id, f.name); }} className="p-1 px-1.5 border border-gray-100 rounded text-gray-300 hover:text-red-500 hover:border-red-500 transition-colors bg-white shadow-sm">
                                                            <Trash2 size={12} />
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <p className="text-sm text-gray-600 line-clamp-2">{f.business_goal}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {isModuleModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white p-8 rounded-lg w-full max-w-md">
                        <h2 className="text-xl font-bold mb-4">{isEditMode ? 'Edit Module' : 'Add Module'}</h2>
                        <form onSubmit={(e) => {
                            e.preventDefault();
                            if (isEditMode && editingModuleId) {
                                updateModuleMutation.mutate({ id: editingModuleId, data: moduleFormData });
                            } else {
                                createModuleMutation.mutate(moduleFormData);
                            }
                        }}>
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Module Name</label>
                                <input
                                    className="w-full border p-2 rounded"
                                    value={moduleFormData.name}
                                    onChange={e => setModuleFormData({ ...moduleFormData, name: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                                <textarea
                                    className="w-full border p-2 rounded"
                                    rows={3}
                                    value={moduleFormData.description}
                                    onChange={e => setModuleFormData({ ...moduleFormData, description: e.target.value })}
                                />
                            </div>
                            <div className="flex justify-end space-x-3">
                                <button type="button" onClick={closeModuleModal} className="text-gray-600">Cancel</button>
                                <button type="submit" className="bg-primary text-white px-4 py-2 rounded">
                                    {isEditMode ? 'Update' : 'Create'} Module
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {isFeatureModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white p-8 rounded-lg w-full max-w-md">
                        <h2 className="text-xl font-bold mb-4">{isEditMode ? 'Edit Feature' : 'Add Feature'}</h2>
                        <form onSubmit={(e) => {
                            e.preventDefault();
                            if (isEditMode && editingFeatureId) {
                                updateFeatureMutation.mutate({ id: editingFeatureId, data: featureFormData });
                            } else {
                                createFeatureMutation.mutate(featureFormData);
                            }
                        }}>
                            <div className="mb-3">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Feature Name</label>
                                <input
                                    className="w-full border p-2 rounded"
                                    value={featureFormData.name}
                                    onChange={e => setFeatureFormData({ ...featureFormData, name: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="mb-3">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Module (Optional)</label>
                                <select
                                    className="w-full border p-2 rounded"
                                    value={featureFormData.module_id}
                                    onChange={e => setFeatureFormData({ ...featureFormData, module_id: e.target.value })}
                                >
                                    <option value="">None</option>
                                    {modules?.map((m: any) => (
                                        <option key={m.id} value={m.id}>{m.name}</option>
                                    ))}
                                </select>
                            </div>
                            {isEditMode && (
                                <div className="mb-3">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                                    <select
                                        className="w-full border p-2 rounded"
                                        value={featureFormData.status}
                                        onChange={e => setFeatureFormData({ ...featureFormData, status: e.target.value } as any)}
                                    >
                                        <option value="todo">To Do</option>
                                        <option value="in_dev">In Dev</option>
                                        <option value="testing">Testing</option>
                                        <option value="demo">In Demo</option>
                                        <option value="completed">Completed</option>
                                    </select>
                                </div>
                            )}
                            <div className="mb-3">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Business Goal</label>
                                <textarea
                                    className="w-full border p-2 rounded"
                                    rows={3}
                                    value={featureFormData.business_goal}
                                    onChange={e => setFeatureFormData({ ...featureFormData, business_goal: e.target.value })}
                                />
                            </div>
                            <div className="mb-4 flex items-center">
                                <input
                                    type="checkbox"
                                    id="demo"
                                    className="mr-2"
                                    checked={featureFormData.requires_client_demo}
                                    onChange={e => setFeatureFormData({ ...featureFormData, requires_client_demo: e.target.checked })}
                                />
                                <label htmlFor="demo" className="text-sm">Requires Client Demo</label>
                            </div>
                            <div className="flex justify-end space-x-3">
                                <button type="button" onClick={closeFeatureModal} className="text-gray-600">Cancel</button>
                                <button type="submit" className="bg-primary text-white px-4 py-2 rounded">
                                    {isEditMode ? 'Update' : 'Create'} Feature
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProductDetail;
