import { useQuery } from '@tanstack/react-query';
import axios from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useState } from 'react';
import { TrendingUp, Award, Target, BarChart3 } from 'lucide-react';

type Period = 'today' | 'yesterday' | 'this_week' | 'last_week' | 'this_month' | 'last_month' | 'all_time';
type ViewType = 'individual' | 'team' | 'product';

const Dashboard = () => {
    const { user } = useAuth();
    const [period, setPeriod] = useState<Period>('today');
    const [viewType, setViewType] = useState<ViewType>('individual');
    const [selectedProductId, setSelectedProductId] = useState<string>('');

    const isArchitectOrLead = user?.role === 'architect' || user?.role === 'lead';

    // Fetch individual productivity
    const { data: individualData, isLoading: loadingIndividual } = useQuery({
        queryKey: ['productivity', 'individual', period],
        queryFn: async () => {
            const res = await axios.get(`/productivity/individual?period=${period}`);
            return res.data;
        },
        enabled: viewType === 'individual'
    });

    // Fetch team productivity
    const { data: teamData, isLoading: loadingTeam } = useQuery({
        queryKey: ['productivity', 'team', period],
        queryFn: async () => {
            const res = await axios.get(`/productivity/team?period=${period}`);
            return res.data;
        },
        enabled: viewType === 'team' && isArchitectOrLead
    });

    // Fetch product productivity
    const { data: productData, isLoading: loadingProduct } = useQuery({
        queryKey: ['productivity', 'product', selectedProductId, period],
        queryFn: async () => {
            const res = await axios.get(`/productivity/product/${selectedProductId}?period=${period}`);
            return res.data;
        },
        enabled: viewType === 'product' && isArchitectOrLead && !!selectedProductId
    });

    // Fetch products list for product view
    const { data: products } = useQuery({
        queryKey: ['products'],
        queryFn: async () => {
            const res = await axios.get('/products');
            return res.data;
        },
        enabled: isArchitectOrLead
    });

    const periods = [
        { value: 'today', label: 'Today' },
        { value: 'yesterday', label: 'Yesterday' },
        { value: 'this_week', label: 'This Week' },
        { value: 'last_week', label: 'Last Week' },
        { value: 'this_month', label: 'This Month' },
        { value: 'last_month', label: 'Last Month' },
        { value: 'all_time', label: 'All Time' }
    ];
    const periodLabel = periods.find(p => p.value === period)?.label || 'Today';
    const isLoading = loadingIndividual || loadingTeam || loadingProduct;

    return (
        <div>
            <h1 className="text-3xl font-bold mb-6">Productivity Dashboard</h1>

            {/* View Tabs - Only show for Architect/Lead */}
            {isArchitectOrLead && (
                <div className="flex flex-wrap gap-2 mb-6">
                    <button
                        onClick={() => setViewType('individual')}
                        className={`px-4 py-2 rounded-lg font-medium transition-colors ${viewType === 'individual'
                            ? 'bg-primary text-white'
                            : 'bg-white text-gray-600 hover:bg-gray-100'
                            }`}
                    >
                        My Productivity
                    </button>
                    <button
                        onClick={() => setViewType('team')}
                        className={`px-4 py-2 rounded-lg font-medium transition-colors ${viewType === 'team'
                            ? 'bg-primary text-white'
                            : 'bg-white text-gray-600 hover:bg-gray-100'
                            }`}
                    >
                        Team Productivity
                    </button>
                    <button
                        onClick={() => setViewType('product')}
                        className={`px-4 py-2 rounded-lg font-medium transition-colors ${viewType === 'product'
                            ? 'bg-primary text-white'
                            : 'bg-white text-gray-600 hover:bg-gray-100'
                            }`}
                    >
                        Product Productivity
                    </button>
                </div>
            )}

            {/* Period Selector */}
            <div className="flex flex-wrap gap-2 mb-6">
                {periods.map(p => (
                    <button
                        key={p.value}
                        onClick={() => setPeriod(p.value as Period)}
                        className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${period === p.value
                            ? 'bg-accent text-white'
                            : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-300'
                            }`}
                    >
                        {p.label}
                    </button>
                ))}
            </div>

            {/* Product Selector for Product View */}
            {viewType === 'product' && (
                <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Select Product</label>
                    <select
                        value={selectedProductId}
                        onChange={e => setSelectedProductId(e.target.value)}
                        className="border border-gray-300 rounded-lg px-4 py-2 w-full md:w-64"
                    >
                        <option value="">Choose a product...</option>
                        {products?.map((product: any) => (
                            <option key={product.id} value={product.id}>
                                {product.name}
                            </option>
                        ))}
                    </select>
                </div>
            )}

            {isLoading ? (
                <div className="text-center py-12 text-gray-500">Loading productivity data...</div>
            ) : (
                <>
                    {/* Individual View */}
                    {viewType === 'individual' && individualData && (
                        <div>
                            <h2 className="text-xl font-semibold mb-4">My Productivity - {periodLabel}</h2>

                            {/* Summary Cards */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                                <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-6 rounded-lg shadow-lg">
                                    <div className="flex items-center justify-between mb-2">
                                        <h3 className="text-sm font-medium opacity-90">Total Story Points</h3>
                                        <TrendingUp size={24} />
                                    </div>
                                    <p className="text-4xl font-bold">{individualData.totalStoryPoints}</p>
                                </div>
                                <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-6 rounded-lg shadow-lg">
                                    <div className="flex items-center justify-between mb-2">
                                        <h3 className="text-sm font-medium opacity-90">Tasks Completed</h3>
                                        <Award size={24} />
                                    </div>
                                    <p className="text-4xl font-bold">{individualData.totalTasks}</p>
                                </div>
                                <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white p-6 rounded-lg shadow-lg">
                                    <div className="flex items-center justify-between mb-2">
                                        <h3 className="text-sm font-medium opacity-90">Avg Points/Task</h3>
                                        <Target size={24} />
                                    </div>
                                    <p className="text-4xl font-bold">
                                        {individualData.totalTasks > 0
                                            ? (individualData.totalStoryPoints / individualData.totalTasks).toFixed(1)
                                            : '0'}
                                    </p>
                                </div>
                            </div>

                            {/* Breakdown by Task Type */}
                            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                                <h3 className="text-lg font-semibold mb-4 flex items-center">
                                    <BarChart3 size={20} className="mr-2" />
                                    Breakdown by Task Type
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                                    {Object.entries(individualData.breakdown).map(([type, data]: [string, any]) => (
                                        <div key={type} className="border border-gray-200 rounded-lg p-4">
                                            <h4 className="text-xs font-medium text-gray-500 uppercase mb-2">{type}</h4>
                                            <div className="text-2xl font-bold text-primary">{data.points}</div>
                                            <div className="text-sm text-gray-600">{data.tasks} tasks</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Team View */}
                    {viewType === 'team' && teamData && (
                        <div>
                            <h2 className="text-xl font-semibold mb-4">Team Productivity - {periodLabel}</h2>

                            {/* Team Summary */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                                <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 text-white p-6 rounded-lg shadow-lg">
                                    <h3 className="text-sm font-medium opacity-90 mb-2">Team Total Story Points</h3>
                                    <p className="text-4xl font-bold">{teamData.totalTeamStoryPoints}</p>
                                </div>
                                <div className="bg-gradient-to-br from-teal-500 to-teal-600 text-white p-6 rounded-lg shadow-lg">
                                    <h3 className="text-sm font-medium opacity-90 mb-2">Team Total Tasks</h3>
                                    <p className="text-4xl font-bold">{teamData.totalTeamTasks}</p>
                                </div>
                            </div>

                            {/* Team Members Table */}
                            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Team Member</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Story Points</th>
                                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Tasks</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {teamData.members.map((member: any) => (
                                            <tr key={member.id} className="hover:bg-gray-50">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="font-medium text-gray-900">{member.name}</div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className="capitalize text-sm text-gray-600">{member.role}</span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-center">
                                                    <span className="text-lg font-bold text-primary">{member.storyPoints}</span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-center">
                                                    <span className="text-gray-900">{member.taskCount}</span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Product View */}
                    {viewType === 'product' && productData && (
                        <div>
                            <h2 className="text-xl font-semibold mb-4">
                                {productData.product.name} Productivity - {periodLabel}
                            </h2>

                            {/* Product Summary */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                                <div className="bg-gradient-to-br from-orange-500 to-orange-600 text-white p-6 rounded-lg shadow-lg">
                                    <h3 className="text-sm font-medium opacity-90 mb-2">Product Story Points</h3>
                                    <p className="text-4xl font-bold">{productData.totalStoryPoints}</p>
                                </div>
                                <div className="bg-gradient-to-br from-pink-500 to-pink-600 text-white p-6 rounded-lg shadow-lg">
                                    <h3 className="text-sm font-medium opacity-90 mb-2">Product Tasks</h3>
                                    <p className="text-4xl font-bold">{productData.totalTasks}</p>
                                </div>
                            </div>

                            {/* Contributors Table */}
                            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                                <h3 className="text-lg font-semibold p-6 border-b border-gray-200">Contributors</h3>
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Team Member</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Story Points</th>
                                            <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Tasks</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {productData.members.map((member: any) => (
                                            <tr key={member.id} className="hover:bg-gray-50">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="font-medium text-gray-900">{member.name}</div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className="capitalize text-sm text-gray-600">{member.role}</span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-center">
                                                    <span className="text-lg font-bold text-primary">{member.storyPoints}</span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-center">
                                                    <span className="text-gray-900">{member.taskCount}</span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Empty States */}
                    {viewType === 'individual' && individualData?.totalTasks === 0 && (
                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
                            <p className="text-gray-500">No completed tasks for {periodLabel.toLowerCase()}</p>
                        </div>
                    )}

                    {viewType === 'team' && teamData?.totalTeamTasks === 0 && (
                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
                            <p className="text-gray-500">No team activity for {periodLabel.toLowerCase()}</p>
                        </div>
                    )}

                    {viewType === 'product' && !selectedProductId && (
                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
                            <p className="text-gray-500">Please select a product to view productivity metrics</p>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default Dashboard;
