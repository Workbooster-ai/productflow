import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from '../api/axios';
import { MessageCircleQuestion, X } from 'lucide-react';

interface RaiseDoubtButtonProps {
    entityType: 'feature' | 'task';
    entityId: number;
    entityName: string;
    autoOpen?: boolean;
    onClose?: () => void;
}

const RaiseDoubtButton = ({ entityType, entityId, entityName, autoOpen = false, onClose }: RaiseDoubtButtonProps) => {
    const queryClient = useQueryClient();
    const [isOpen, setIsOpen] = useState(autoOpen);
    const [formData, setFormData] = useState({
        doubt_type: 'requirement',
        title: '',
        description: '',
        assigned_to: ''
    });

    useEffect(() => {
        if (autoOpen) setIsOpen(true);
    }, [autoOpen]);

    const { data: users } = useQuery({
        queryKey: ['users'],
        queryFn: async () => {
            const res = await axios.get('/users');
            return res.data;
        }
    });

    const createDoubtMutation = useMutation({
        mutationFn: (data: any) => {
            console.log('Frontend submitting data:', data);
            return axios.post('/doubts', data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['doubts', entityType, entityId] });
            queryClient.invalidateQueries({ queryKey: ['my-assigned-doubts'] });
            queryClient.invalidateQueries({ queryKey: ['all-doubts'] });
            setIsOpen(false);
            setFormData({ doubt_type: 'requirement', title: '', description: '', assigned_to: '' });
            if (onClose) onClose();
            alert('Doubt raised successfully!');
        },
        onError: (error: any) => {
            console.error('Doubt submission error:', error);
            alert(`Failed to raise doubt: ${error.response?.data?.message || error.message}`);
        }
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // Generate a title from description (first 50 chars) since title field is removed
        const generatedTitle = formData.description.length > 50
            ? formData.description.substring(0, 50) + '...'
            : formData.description;

        createDoubtMutation.mutate({
            entity_type: entityType,
            entity_id: entityId,
            doubt_type: formData.doubt_type,
            title: generatedTitle,
            description: formData.description,
            assigned_to: formData.assigned_to || null
        });
    };

    const handleClose = () => {
        setIsOpen(false);
        if (onClose) onClose();
    };

    // If autoOpen, don't render button - just render the form directly
    if (autoOpen) {
        return (
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Doubt Type *</label>
                        <select
                            className="w-full border rounded-lg p-2"
                            value={formData.doubt_type}
                            onChange={e => setFormData({ ...formData, doubt_type: e.target.value })}
                        >
                            <option value="requirement">Requirement</option>
                            <option value="technical">Technical / Design</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Assign To *</label>
                        <select
                            className="w-full border rounded-lg p-2"
                            value={formData.assigned_to}
                            onChange={e => setFormData({ ...formData, assigned_to: e.target.value })}
                            required
                        >
                            <option value="">Select Team Member</option>
                            {users?.filter((u: any) => ['architect', 'lead', 'developer', 'tester'].includes(u.role))
                                .map((user: any) => (
                                    <option key={user.id} value={user.id}>
                                        {user.name} ({user.role})
                                    </option>
                                ))}
                        </select>
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
                    <textarea
                        className="w-full border rounded-lg p-2"
                        placeholder="Describe your doubt in detail..."
                        rows={4}
                        value={formData.description}
                        onChange={e => setFormData({ ...formData, description: e.target.value })}
                        required
                    />
                </div>

                <div className="flex justify-end space-x-3 pt-4">
                    <button
                        type="button"
                        onClick={handleClose}
                        className="px-4 py-2 text-gray-600 hover:text-gray-800"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        className="px-4 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600"
                        disabled={createDoubtMutation.isPending}
                    >
                        {createDoubtMutation.isPending ? 'Submitting...' : 'Submit Doubt'}
                    </button>
                </div>
            </form>
        );
    }

    return (
        <>
            <button
                onClick={() => setIsOpen(true)}
                className="flex items-center space-x-2 px-3 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition-colors"
            >
                <MessageCircleQuestion size={18} />
                <span>Raise Doubt</span>
            </button>

            {isOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg w-full max-w-lg max-h-[90vh] overflow-y-auto">
                        <div className="flex justify-between items-center p-4 border-b">
                            <h2 className="text-lg font-bold">Raise Doubt</h2>
                            <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-gray-600">
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-4 space-y-4">
                            <div className="bg-gray-50 p-3 rounded text-sm">
                                <span className="text-gray-500">Regarding:</span>{' '}
                                <span className="font-medium capitalize">{entityType}</span> - {entityName}
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Doubt Type *</label>
                                <select
                                    className="w-full border rounded-lg p-2"
                                    value={formData.doubt_type}
                                    onChange={e => setFormData({ ...formData, doubt_type: e.target.value })}
                                    required
                                >
                                    <option value="requirement">Requirement Clarification</option>
                                    <option value="technical">Technical / Design</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
                                <textarea
                                    className="w-full border rounded-lg p-2"
                                    placeholder="Describe your doubt in detail..."
                                    rows={4}
                                    value={formData.description}
                                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Assign To</label>
                                <select
                                    className="w-full border rounded-lg p-2"
                                    value={formData.assigned_to}
                                    onChange={e => setFormData({ ...formData, assigned_to: e.target.value })}
                                >
                                    <option value="">Select Team Member</option>
                                    {users?.filter((u: any) => ['architect', 'lead', 'developer', 'tester'].includes(u.role))
                                        .map((user: any) => (
                                            <option key={user.id} value={user.id}>
                                                {user.name} ({user.role})
                                            </option>
                                        ))}
                                </select>
                            </div>

                            <div className="flex justify-end space-x-3 pt-4 border-t">
                                <button
                                    type="button"
                                    onClick={() => setIsOpen(false)}
                                    className="px-4 py-2 text-gray-600 hover:text-gray-800"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600"
                                    disabled={createDoubtMutation.isPending}
                                >
                                    {createDoubtMutation.isPending ? 'Submitting...' : 'Submit Doubt'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
};

export default RaiseDoubtButton;
