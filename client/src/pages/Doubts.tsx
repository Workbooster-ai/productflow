import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '../api/axios';
import { MessageCircleQuestion, CheckCircle, Clock, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Doubts = () => {
    const { user: currentUser } = useAuth();
    const queryClient = useQueryClient();
    const [expandedDoubt, setExpandedDoubt] = useState<number | null>(null);
    const [resolution, setResolution] = useState('');

    const isArchitectOrLead = currentUser?.role === 'architect' || currentUser?.role === 'lead';

    // Fetch doubts assigned to current user OR all doubts for architect/lead
    const { data: myDoubts, isLoading: isLoadingMy } = useQuery({
        queryKey: ['my-assigned-doubts'],
        queryFn: async () => {
            const res = await axios.get('/doubts/my');
            return res.data;
        }
    });

    // Fetch ALL doubts for architect/lead
    const { data: allDoubts, isLoading: isLoadingAll } = useQuery({
        queryKey: ['all-doubts'],
        queryFn: async () => {
            const res = await axios.get('/doubts');
            return res.data;
        },
        enabled: isArchitectOrLead
    });

    const updateDoubtMutation = useMutation({
        mutationFn: ({ id, ...data }: any) => axios.put(`/doubts/${id}`, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['my-assigned-doubts'] });
            queryClient.invalidateQueries({ queryKey: ['all-doubts'] });
            setResolution('');
        }
    });

    const isLoading = isLoadingMy || (isArchitectOrLead && isLoadingAll);

    if (isLoading) return <div>Loading doubts...</div>;

    const doubtsToShow = isArchitectOrLead ? allDoubts : myDoubts;

    return (
        <div className="p-6">
            <div className="flex items-center space-x-3 mb-6">
                <MessageCircleQuestion size={28} className="text-amber-500" />
                <h1 className="text-2xl font-bold">
                    {isArchitectOrLead ? 'All Doubts & Clarifications' : 'My Doubts & Clarifications'}
                </h1>
            </div>

            {(!doubtsToShow || doubtsToShow.length === 0) ? (
                <div className="text-gray-400 text-sm py-12 text-center border border-dashed rounded-lg bg-white">
                    {isArchitectOrLead ? 'No doubts raised yet' : 'No doubts assigned to you or raised by you'}
                </div>
            ) : (
                <div className="space-y-4">
                    {doubtsToShow.map((doubt: any) => (
                        <div key={doubt.id} className="border rounded-lg overflow-hidden bg-white shadow-sm">
                            <div
                                className="flex items-center justify-between p-4 bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors"
                                onClick={() => setExpandedDoubt(expandedDoubt === doubt.id ? null : doubt.id)}
                            >
                                <div className="flex items-center space-x-4">
                                    {doubt.status === 'open' ? (
                                        <AlertCircle size={20} className="text-amber-500" />
                                    ) : doubt.status === 'in_progress' ? (
                                        <Clock size={20} className="text-blue-500" />
                                    ) : (
                                        <CheckCircle size={20} className="text-green-500" />
                                    )}
                                    <div>
                                        <div className="font-medium text-base">
                                            {doubt.entity_type === 'task' ? `Task: ${doubt.entity_name || 'Unknown'}` : `Feature: ${doubt.entity_name || 'Unknown'}`}
                                        </div>
                                        <div className="text-sm text-gray-500 flex items-center space-x-2 mt-1">
                                            <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${doubt.doubt_type === 'requirement' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                                                {doubt.doubt_type}
                                            </span>
                                            <span>• Raised by {doubt.raised_by_name}</span>
                                            <span className="text-gray-400">• {new Date(doubt.created_at).toLocaleDateString()}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center space-x-3">
                                    <span className={`text-xs px-2 py-1 rounded capitalize font-medium ${doubt.status === 'open' ? 'bg-amber-100 text-amber-800' :
                                        doubt.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                                            'bg-green-100 text-green-800'
                                        }`}>
                                        {doubt.status.replace('_', ' ')}
                                    </span>
                                    {expandedDoubt === doubt.id ? <ChevronUp size={20} className="text-gray-400" /> : <ChevronDown size={20} className="text-gray-400" />}
                                </div>
                            </div>

                            {expandedDoubt === doubt.id && (
                                <div className="p-6 border-t bg-white space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">Issue / Question</h4>
                                            <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
                                                {/* Make sure query is properly sanitized to prevent XSS if manually inserted, but React handles text content safely by default */}
                                                <p className="text-sm text-gray-800 whitespace-pre-wrap">{doubt.description}</p>
                                            </div>
                                        </div>

                                        <div>
                                            {doubt.assigned_to_name && (
                                                <div className="mb-4">
                                                    <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">Assigned To</h4>
                                                    <div className="flex items-center space-x-2">
                                                        <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center text-xs font-bold text-indigo-700">
                                                            {doubt.assigned_to_name.charAt(0)}
                                                        </div>
                                                        <span className="text-sm font-medium">{doubt.assigned_to_name}</span>
                                                    </div>
                                                </div>
                                            )}

                                            {doubt.resolution && (
                                                <div>
                                                    <h4 className="text-xs font-semibold text-green-700 uppercase mb-2">Resolution</h4>
                                                    <div className="bg-green-50 p-4 rounded-lg border border-green-100">
                                                        <p className="text-sm text-gray-800 whitespace-pre-wrap">{doubt.resolution}</p>
                                                        {doubt.resolved_by_name && (
                                                            <div className="mt-2 pt-2 border-t border-green-100 flex items-center justify-between text-xs text-green-700">
                                                                <span>Clarified by {doubt.resolved_by_name}</span>
                                                                {doubt.resolved_at && <span>{new Date(doubt.resolved_at).toLocaleDateString()}</span>}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Reply Section for open/in_progress doubts */}
                                    {['open', 'in_progress'].includes(doubt.status) && (
                                        <div className="border-t pt-6 mt-2">
                                            <h4 className="text-sm font-semibold text-gray-700 mb-3">Add Reply / Resolution</h4>
                                            <textarea
                                                className="w-full border rounded-lg p-3 text-sm mb-3 focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-shadow"
                                                placeholder="Type your response or clarification here..."
                                                rows={4}
                                                value={resolution}
                                                onChange={e => setResolution(e.target.value)}
                                            />
                                            <div className="flex flex-wrap gap-3">
                                                {doubt.status === 'open' && (
                                                    <button
                                                        onClick={() => {
                                                            updateDoubtMutation.mutate({ id: doubt.id, status: 'in_progress', resolution: resolution || undefined });
                                                        }}
                                                        className="px-4 py-2 text-sm font-medium bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors border border-blue-200"
                                                    >
                                                        Mark In Progress
                                                    </button>
                                                )}
                                                <button
                                                    onClick={() => {
                                                        updateDoubtMutation.mutate({ id: doubt.id, status: 'clarified', resolution: resolution });
                                                    }}
                                                    className="px-4 py-2 text-sm font-medium bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                                    disabled={!resolution}
                                                >
                                                    Mark Clarified
                                                </button>
                                                <div className="flex-1"></div>
                                                <button
                                                    onClick={() => {
                                                        updateDoubtMutation.mutate({ id: doubt.id, status: 'closed' });
                                                    }}
                                                    className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
                                                >
                                                    Close Doubt
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default Doubts;
