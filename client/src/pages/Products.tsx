import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import axios from '../api/axios';
import { Plus, Pencil } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface Product {
    id: number;
    name: string;
    description: string;
    client_name: string; // Keep for backward compatibility or display
    start_date?: string;
    status: string;
    category: 'platform_base' | 'platform_custom' | 'saas_standard';
    client_id?: number;
}

interface Client {
    id: number;
    name: string;
    contact_email?: string;
}

const Products = () => {
    const { user } = useAuth();
    const canManage = ['architect', 'lead'].includes(user?.role || '');
    const queryClient = useQueryClient();
    const [isProductModalOpen, setIsProductModalOpen] = useState(false);
    const [isClientModalOpen, setIsClientModalOpen] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [editingProductId, setEditingProductId] = useState<number | null>(null);
    const [productFormData, setProductFormData] = useState({
        name: '',
        description: '',
        client_name: '', // Deprecated but kept for UI if needed
        start_date: '',
        status: 'active',
        category: 'saas_standard',
        client_id: '',
    });
    const [clientFormData, setClientFormData] = useState({ name: '', contact_email: '', contact_phone: '', notes: '' });

    // Fetch Products
    const { data: products, isLoading: isLoadingProducts, error: productsError } = useQuery({
        queryKey: ['products'],
        queryFn: async () => {
            const res = await axios.get('/products');
            return res.data;
        }
    });

    // Fetch Clients
    const { data: clients, isLoading: isLoadingClients } = useQuery({
        queryKey: ['clients'],
        queryFn: async () => {
            const res = await axios.get('/clients');
            return res.data;
        }
    });

    const createProductMutation = useMutation({
        mutationFn: (newProduct: any) => axios.post('/products', newProduct),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['products'] });
            closeProductModal();
        },
    });

    const updateProductMutation = useMutation({
        mutationFn: ({ id, data }: { id: number; data: any }) => axios.put(`/products/${id}`, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['products'] });
            closeProductModal();
        },
    });

    const createClientMutation = useMutation({
        mutationFn: (newClient: any) => axios.post('/clients', newClient),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['clients'] });
            setIsClientModalOpen(false);
            setClientFormData({ name: '', contact_email: '', contact_phone: '', notes: '' });
        },
    });

    const openCreateModal = () => {
        setIsEditMode(false);
        setEditingProductId(null);
        setProductFormData({
            name: '',
            description: '',
            client_name: '',
            start_date: '',
            status: 'active',
            category: 'saas_standard',
            client_id: '',
        });
        setIsProductModalOpen(true);
    };

    const openEditModal = (e: React.MouseEvent, product: Product) => {
        e.preventDefault();
        e.stopPropagation();
        setIsEditMode(true);
        setEditingProductId(product.id);
        const formattedDate = product.start_date ? new Date(product.start_date).toISOString().split('T')[0] : '';
        setProductFormData({
            name: product.name || '',
            description: product.description || '',
            client_name: product.client_name || '',
            start_date: formattedDate,
            status: product.status || 'active',
            category: product.category || 'saas_standard',
            client_id: product.client_id ? product.client_id.toString() : '',
        });
        setIsProductModalOpen(true);
    };

    const closeProductModal = () => {
        setIsProductModalOpen(false);
        setIsEditMode(false);
        setEditingProductId(null);
        setProductFormData({
            name: '',
            description: '',
            client_name: '',
            start_date: '',
            status: 'active',
            category: 'saas_standard',
            client_id: '',
        });
    };

    const handleProductSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const payload = {
            ...productFormData,
            client_id: productFormData.category === 'platform_custom' && productFormData.client_id ? parseInt(productFormData.client_id) : null,
        };

        if (isEditMode && editingProductId) {
            updateProductMutation.mutate({ id: editingProductId, data: payload });
        } else {
            createProductMutation.mutate(payload);
        }
    };

    const handleClientSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        createClientMutation.mutate(clientFormData);
    };

    if (isLoadingProducts) return <div>Loading...</div>;
    if (productsError) return <div>Error loading products: {(productsError as any).message}</div>;

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Products</h1>
                {canManage && (
                    <div className="flex space-x-3">
                        <button
                            onClick={() => setIsClientModalOpen(true)}
                            className="bg-white text-gray-700 border border-gray-300 px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-gray-50 transition-colors"
                        >
                            <Plus size={18} />
                            <span>Add Client</span>
                        </button>
                        <button
                            onClick={openCreateModal}
                            className="bg-primary text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-secondary transition-colors"
                        >
                            <Plus size={18} />
                            <span>New Product</span>
                        </button>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {products?.map((product: Product) => (
                    <Link to={`/products/${product.id}`} key={product.id} className="block bg-white p-6 rounded-lg shadow-sm border border-gray-200 hover:border-primary transition-colors relative group">
                        {canManage && (
                            <button
                                onClick={(e) => openEditModal(e, product)}
                                className="absolute top-3 right-3 p-2 bg-gray-100 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-gray-200"
                                title="Edit Product"
                            >
                                <Pencil size={16} className="text-gray-600" />
                            </button>
                        )}
                        <div className="mb-2">
                            <span className={`text-xs px-2 py-1 rounded-full ${product.category === 'platform_base' ? 'bg-blue-100 text-blue-800' :
                                product.category === 'platform_custom' ? 'bg-purple-100 text-purple-800' :
                                    'bg-green-100 text-green-800'
                                }`}>
                                {product.category === 'platform_base' ? 'Platform (Base)' :
                                    product.category === 'platform_custom' ? 'Platform (Custom)' : 'SaaS (Standard)'}
                            </span>
                        </div>
                        <h3 className="font-bold text-xl mb-2">{product.name}</h3>
                        <p className="text-gray-600 text-sm mb-4 line-clamp-2">{product.description}</p>
                        {product.start_date && (
                            <p className="text-gray-500 text-xs mb-2">Start: {new Date(product.start_date).toLocaleDateString()}</p>
                        )}
                        <div className="flex justify-between text-xs text-gray-500 border-t pt-4">
                            <span>
                                {product.category === 'platform_custom' ? `Client: ${product.client_name || 'None'}` : 'Start generic'}
                            </span>
                            <span className="capitalize">{product.status}</span>
                        </div>
                    </Link>
                ))}
            </div>

            {/* Product Modal */}
            {isProductModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white p-8 rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
                        <h2 className="text-xl font-bold mb-4">{isEditMode ? 'Edit Product' : 'Create New Product'}</h2>
                        <form onSubmit={handleProductSubmit}>
                            <div className="mb-3">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Product Name</label>
                                <input
                                    className="w-full border p-2 rounded"
                                    value={productFormData.name}
                                    onChange={e => setProductFormData({ ...productFormData, name: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="mb-3">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                                <select
                                    className="w-full border p-2 rounded"
                                    value={productFormData.category}
                                    onChange={e => setProductFormData({ ...productFormData, category: e.target.value as any })}
                                >
                                    <option value="saas_standard">SaaS Product (Standard)</option>
                                    <option value="platform_base">Platform Solution (Base)</option>
                                    <option value="platform_custom">Platform Solution (Custom)</option>
                                </select>
                            </div>

                            {productFormData.category === 'platform_custom' && (
                                <div className="mb-3">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Client</label>
                                    <div className="flex space-x-2">
                                        <select
                                            className="w-full border p-2 rounded"
                                            value={productFormData.client_id}
                                            onChange={e => setProductFormData({ ...productFormData, client_id: e.target.value })}
                                            required
                                            disabled={isLoadingClients}
                                        >
                                            <option value="">{isLoadingClients ? 'Loading Clients...' : 'Select Client'}</option>
                                            {clients?.map((client: Client) => (
                                                <option key={client.id} value={client.id}>{client.name}</option>
                                            ))}
                                        </select>
                                        <button
                                            type="button"
                                            onClick={() => setIsClientModalOpen(true)}
                                            className="bg-gray-100 hover:bg-gray-200 p-2 rounded border"
                                            title="Add New Client"
                                        >
                                            <Plus size={20} />
                                        </button>
                                    </div>
                                </div>
                            )}

                            <div className="mb-3">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                                <textarea
                                    className="w-full border p-2 rounded"
                                    rows={3}
                                    value={productFormData.description}
                                    onChange={e => setProductFormData({ ...productFormData, description: e.target.value })}
                                />
                            </div>

                            <div className="mb-3">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                                <input
                                    type="date"
                                    className="w-full border p-2 rounded"
                                    value={productFormData.start_date}
                                    onChange={e => setProductFormData({ ...productFormData, start_date: e.target.value })}
                                />
                            </div>

                            {isEditMode && (
                                <div className="mb-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                                    <select
                                        className="w-full border p-2 rounded"
                                        value={productFormData.status}
                                        onChange={e => setProductFormData({ ...productFormData, status: e.target.value })}
                                    >
                                        <option value="active">Active</option>
                                        <option value="paused">Paused</option>
                                        <option value="completed">Completed</option>
                                    </select>
                                </div>
                            )}

                            <div className="flex justify-end space-x-3 mt-4">
                                <button type="button" onClick={closeProductModal} className="px-4 py-2 text-gray-600 hover:text-gray-800">Cancel</button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-primary text-white rounded hover:bg-secondary"
                                    disabled={createProductMutation.isPending || updateProductMutation.isPending}
                                >
                                    {createProductMutation.isPending || updateProductMutation.isPending ? 'Saving...' : (isEditMode ? 'Update' : 'Create')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Client Modal */}
            {isClientModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]">
                    <div className="bg-white p-8 rounded-lg w-full max-w-md">
                        <h2 className="text-xl font-bold mb-4">Add New Client</h2>
                        <form onSubmit={handleClientSubmit}>
                            <div className="mb-3">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Client Name *</label>
                                <input
                                    className="w-full border p-2 rounded"
                                    value={clientFormData.name}
                                    onChange={e => setClientFormData({ ...clientFormData, name: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="mb-3">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Contact Email</label>
                                <input
                                    type="email"
                                    className="w-full border p-2 rounded"
                                    value={clientFormData.contact_email}
                                    onChange={e => setClientFormData({ ...clientFormData, contact_email: e.target.value })}
                                />
                            </div>
                            <div className="mb-3">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Contact Phone</label>
                                <input
                                    className="w-full border p-2 rounded"
                                    value={clientFormData.contact_phone}
                                    onChange={e => setClientFormData({ ...clientFormData, contact_phone: e.target.value })}
                                />
                            </div>
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                                <textarea
                                    className="w-full border p-2 rounded"
                                    value={clientFormData.notes}
                                    onChange={e => setClientFormData({ ...clientFormData, notes: e.target.value })}
                                />
                            </div>
                            <div className="flex justify-end space-x-3">
                                <button type="button" onClick={() => setIsClientModalOpen(false)} className="px-4 py-2 text-gray-600 hover:text-gray-800">Cancel</button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-primary text-white rounded hover:bg-secondary"
                                    disabled={createClientMutation.isPending}
                                >
                                    {createClientMutation.isPending ? 'Saving...' : 'Add Client'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Products;
