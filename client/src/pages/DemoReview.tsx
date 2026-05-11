import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '../api/axios';
import { ExternalLink } from 'lucide-react';
import { useState } from 'react';

const DemoReview = () => {
    const queryClient = useQueryClient();
    const [reviewNotes, setReviewNotes] = useState('');
    const [actionId, setActionId] = useState<number | null>(null);

    const { data: pendingDemos, isLoading } = useQuery({
        queryKey: ['pending-demos'],
        queryFn: async () => {
            const res = await axios.get('/demos/pending');
            return res.data;
        }
    });

    const reviewMutation = useMutation({
        mutationFn: async ({ id, approved, notes }: { id: number, approved: boolean, notes: string }) => {
            return axios.patch(`/demos/${id}/review`, { approved, review_comments: notes });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['pending-demos'] });
            setActionId(null);
            setReviewNotes('');
        }
    });

    const handleReview = (id: number, approved: boolean) => {
        reviewMutation.mutate({ id, approved, notes: reviewNotes });
    };

    if (isLoading) return <div>Loading...</div>;

    return (
        <div>
            <h1 className="text-2xl font-bold mb-6">Demo Reviews</h1>

            {pendingDemos?.length === 0 ? (
                <div className="text-center py-10 bg-white rounded shadow text-gray-500">
                    No pending demos to review.
                </div>
            ) : (
                <div className="grid gap-6">
                    {pendingDemos?.map((demo: any) => (
                        <div key={demo.id} className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <h3 className="font-bold text-lg">{demo.task_title}</h3>
                                    <p className="text-sm text-gray-500">Developer: {demo.developer_name}</p>
                                </div>
                                <span className="text-xs text-gray-400">{new Date(demo.created_at).toLocaleDateString()}</span>
                            </div>

                            <div className="bg-gray-50 p-4 rounded mb-4">
                                <div className="flex items-center space-x-2 mb-2">
                                    <ExternalLink size={16} className="text-accent" />
                                    <a href={demo.demo_link} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline font-medium">
                                        View Demo Link
                                    </a>
                                </div>
                                <p className="text-gray-700 text-sm">{demo.demo_notes || 'No notes provided.'}</p>
                            </div>

                            {actionId === demo.id ? (
                                <div className="mt-4">
                                    <textarea
                                        className="w-full border p-2 rounded mb-3"
                                        placeholder="Review comments..."
                                        value={reviewNotes}
                                        onChange={e => setReviewNotes(e.target.value)}
                                    />
                                    <div className="flex space-x-3">
                                        <button
                                            onClick={() => handleReview(demo.id, true)}
                                            className="flex-1 bg-green-600 text-white py-2 rounded hover:bg-green-700"
                                        >
                                            Approve
                                        </button>
                                        <button
                                            onClick={() => handleReview(demo.id, false)}
                                            className="flex-1 bg-red-600 text-white py-2 rounded hover:bg-red-700"
                                        >
                                            Request Changes
                                        </button>
                                        <button onClick={() => setActionId(null)} className="px-3 text-gray-500">Cancel</button>
                                    </div>
                                </div>
                            ) : (
                                <button
                                    onClick={() => setActionId(demo.id)}
                                    className="w-full border-2 border-primary text-primary py-2 rounded font-medium hover:bg-gray-50"
                                >
                                    Review Demo
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default DemoReview;
