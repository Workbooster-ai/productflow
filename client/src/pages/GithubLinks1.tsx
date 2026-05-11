import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '../api/axios';
import { Github, Plus, ExternalLink, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const GithubLinks = () => {
    const { user: currentUser } = useAuth();
    const queryClient = useQueryClient();
    const [projectName, setProjectName] = useState('');
    const [githubLink, setGithubLink] = useState('');
    const [isAdding, setIsAdding] = useState(false);

    const isArchitectOrLead = currentUser?.role === 'architect' || currentUser?.role === 'lead';

    const { data: links, isLoading } = useQuery({
        queryKey: ['github-links'],
        queryFn: async () => {
            const res = await axios.get('/github-links');
            return res.data;
        }
    });

    const createLinkMutation = useMutation({
        mutationFn: (newLink: any) => axios.post('/github-links', newLink),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['github-links'] });
            setProjectName('');
            setGithubLink('');
            setIsAdding(false);
        }
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!projectName || !githubLink) return;
        createLinkMutation.mutate({ project_name: projectName, github_link: githubLink });
    };

    if (isLoading) return <div className="p-6">Loading links...</div>;

    return (
        <div className="p-6 max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center space-x-3">
                    <div className="p-2 bg-gray-900 text-white rounded-lg">
                        <Github size={24} />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">GitHub Projects</h1>
                        <p className="text-sm text-gray-500">Manage and share repository links</p>
                    </div>
                </div>
                <button
                    onClick={() => setIsAdding(!isAdding)}
                    className="flex items-center space-x-2 bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors shadow-sm"
                >
                    <Plus size={20} />
                    <span>Add Project</span>
                </button>
            </div>

            {isAdding && (
                <div className="mb-8 bg-white p-6 rounded-xl border border-gray-200 shadow-sm animate-in fade-in slide-in-from-top-4 duration-300">
                    <h2 className="text-lg font-semibold mb-4 text-gray-800">New GitHub Project</h2>
                    <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-sm font-medium text-gray-700">Project Name</label>
                            <input
                                type="text"
                                className="w-full border rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                                placeholder="e.g. ProductFlow Admin"
                                value={projectName}
                                onChange={e => setProjectName(e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-sm font-medium text-gray-700">GitHub URL</label>
                            <input
                                type="url"
                                className="w-full border rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                                placeholder="https://github.com/..."
                                value={githubLink}
                                onChange={e => setGithubLink(e.target.value)}
                                required
                            />
                        </div>
                        <div className="md:col-span-2 flex justify-end space-x-3 mt-2">
                            <button
                                type="button"
                                onClick={() => setIsAdding(false)}
                                className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={createLinkMutation.isPending}
                                className="bg-primary text-white px-6 py-2 rounded-lg hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50"
                            >
                                {createLinkMutation.isPending ? 'Saving...' : 'Save Project'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-gray-50 border-b border-gray-200">
                        <tr>
                            {isArchitectOrLead && (
                                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">User</th>
                            )}
                            <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Project Name</th>
                            <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">GitHub Link</th>
                            <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {(!links || links.length === 0) ? (
                            <tr>
                                <td colSpan={isArchitectOrLead ? 4 : 3} className="px-6 py-12 text-center text-gray-500 italic">
                                    No GitHub projects found
                                </td>
                            </tr>
                        ) : (
                            links.map((link: any) => (
                                <tr key={link.id} className="hover:bg-gray-50/50 transition-colors">
                                    {isArchitectOrLead && (
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center space-x-2">
                                                <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center text-xs font-bold text-indigo-600">
                                                    {link.user_name?.charAt(0) || <User size={14} />}
                                                </div>
                                                <span className="text-sm font-medium text-gray-900">{link.user_name}</span>
                                            </div>
                                        </td>
                                    )}
                                    <td className="px-6 py-4">
                                        <span className="text-sm font-semibold text-gray-900">{link.project_name}</span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center space-x-2 text-primary hover:underline">
                                            <Github size={16} />
                                            <a
                                                href={link.github_link}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-sm font-medium truncate max-w-xs"
                                            >
                                                {link.github_link}
                                            </a>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <a
                                            href={link.github_link}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center space-x-1.5 text-gray-400 hover:text-primary transition-colors"
                                        >
                                            <span className="text-xs font-medium">Open</span>
                                            <ExternalLink size={14} />
                                        </a>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default GithubLinks;
