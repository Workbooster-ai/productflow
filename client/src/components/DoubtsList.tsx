import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '../api/axios';
import { MessageCircleQuestion, CheckCircle, Clock, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface DoubtsListProps {
    entityType: 'feature' | 'task';
    entityId: number;
    showOnlyMyAssigned?: boolean;
}

interface Doubt {
    id: number;
    doubt_type: string;
    title: string;
    description: string;
    status: string;
    resolution: string | null;
    raised_by_name: string;
    assigned_to: number | null;
    assigned_to_name: string | null;
    resolved_by_name: string | null;
    created_at: string;
    resolved_at: string | null;
}

const DoubtsList = ({ entityType, entityId, showOnlyMyAssigned = false }: DoubtsListProps) => {
    const queryClient = useQueryClient();
    const { user } = useAuth();
    const [expandedDoubt, setExpandedDoubt] = useState<number | null>(null);
    const [resolution, setResolution] = useState('');

    const { data: allDoubts, isLoading } = useQuery({
        queryKey: ['doubts', entityType, entityId],
        queryFn: async () => {
            const res = await axios.get(`/doubts/entity/${entityType}/${entityId}`);
            return res.data as Doubt[];
        }
    });

    // Filter doubts based on showOnlyMyAssigned prop
    const doubts = showOnlyMyAssigned && user
        ? allDoubts?.filter(d => d.assigned_to === user.id)
        : allDoubts;

    const updateDoubtMutation = useMutation({
        mutationFn: ({ id, ...data }: any) => axios.put(`/doubts/${id}`, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['doubts', entityType, entityId] });
            setResolution('');
        }
    });

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'open':
                return <AlertCircle size={16} className="text-amber-500" />;
            case 'in_progress':
                return <Clock size={16} className="text-blue-500" />;
            case 'clarified':
            case 'closed':
                return <CheckCircle size={16} className="text-green-500" />;
            default:
                return <MessageCircleQuestion size={16} className="text-gray-400" />;
        }
    };

    const getStatusBadge = (status: string) => {
        const styles: Record<string, string> = {
            open: 'bg-amber-100 text-amber-800',
            in_progress: 'bg-blue-100 text-blue-800',
            clarified: 'bg-green-100 text-green-800',
            closed: 'bg-gray-100 text-gray-800'
        };
        return styles[status] || 'bg-gray-100 text-gray-800';
    };

    const handleResolve = (doubtId: number, newStatus: string) => {
        updateDoubtMutation.mutate({
            id: doubtId,
            status: newStatus,
            resolution: resolution || undefined
        });
    };

    if (isLoading) return <div className="text-gray-500 text-sm">Loading doubts...</div>;

    if (!doubts || doubts.length === 0) {
        return (
            <div className="text-gray-400 text-sm py-4 text-center border border-dashed rounded-lg">
                No doubts raised yet
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {doubts.map(doubt => (
                <div key={doubt.id} className="border rounded-lg overflow-hidden">
                    <div
                        className="flex items-center justify-between p-3 bg-gray-50 cursor-pointer hover:bg-gray-100"
                        onClick={() => setExpandedDoubt(expandedDoubt === doubt.id ? null : doubt.id)}
                    >
                        <div className="flex items-center space-x-3">
                            {getStatusIcon(doubt.status)}
                            <div>
                                <div className="font-medium text-sm">{doubt.title}</div>
                                <div className="text-xs text-gray-500 flex items-center space-x-2">
                                    <span className={`px-1.5 py-0.5 rounded text-xs capitalize ${doubt.doubt_type === 'requirement' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                                        {doubt.doubt_type}
                                    </span>
                                    <span>by {doubt.raised_by_name}</span>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center space-x-3">
                            <span className={`text-xs px-2 py-1 rounded capitalize ${getStatusBadge(doubt.status)}`}>
                                {doubt.status.replace('_', ' ')}
                            </span>
                            {expandedDoubt === doubt.id ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                        </div>
                    </div>

                    {expandedDoubt === doubt.id && (
                        <div className="p-4 border-t bg-white space-y-4">
                            <div>
                                <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">Question</h4>
                                <p className="text-sm text-gray-700 whitespace-pre-wrap">{doubt.description}</p>
                            </div>

                            {doubt.assigned_to_name && (
                                <div className="text-sm">
                                    <span className="text-gray-500">Assigned to:</span>{' '}
                                    <span className="font-medium">{doubt.assigned_to_name}</span>
                                </div>
                            )}

                            {doubt.resolution && (
                                <div className="bg-green-50 p-3 rounded-lg">
                                    <h4 className="text-xs font-semibold text-green-700 uppercase mb-1">Resolution</h4>
                                    <p className="text-sm text-gray-700 whitespace-pre-wrap">{doubt.resolution}</p>
                                    {doubt.resolved_by_name && (
                                        <p className="text-xs text-gray-500 mt-2">
                                            Clarified by {doubt.resolved_by_name} on {new Date(doubt.resolved_at!).toLocaleDateString()}
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* Action buttons for open/in_progress doubts */}
                            {['open', 'in_progress'].includes(doubt.status) && (
                                <div className="border-t pt-4">
                                    <textarea
                                        className="w-full border rounded-lg p-2 text-sm mb-3"
                                        placeholder="Add resolution / clarification..."
                                        rows={3}
                                        value={resolution}
                                        onChange={e => setResolution(e.target.value)}
                                    />
                                    <div className="flex flex-wrap gap-2">
                                        {doubt.status === 'open' && (
                                            <button
                                                onClick={() => handleResolve(doubt.id, 'in_progress')}
                                                className="px-3 py-1.5 text-sm bg-blue-500 text-white rounded hover:bg-blue-600"
                                            >
                                                Mark In Progress
                                            </button>
                                        )}
                                        <button
                                            onClick={() => handleResolve(doubt.id, 'clarified')}
                                            className="px-3 py-1.5 text-sm bg-green-500 text-white rounded hover:bg-green-600"
                                            disabled={!resolution}
                                        >
                                            Mark Clarified
                                        </button>
                                        <button
                                            onClick={() => handleResolve(doubt.id, 'closed')}
                                            className="px-3 py-1.5 text-sm bg-gray-500 text-white rounded hover:bg-gray-600"
                                        >
                                            Close
                                        </button>
                                    </div>
                                </div>
                            )}

                            <div className="text-xs text-gray-400">
                                Raised on {new Date(doubt.created_at).toLocaleString()}
                            </div>
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
};

export default DoubtsList;
