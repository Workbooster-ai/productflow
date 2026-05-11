import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '../api/axios';
import { Github, Plus, ExternalLink, User, Edit2, X, Trash2, FileText, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface PortConfig {
    name: string;
    ip: string;
    frontend_port: string;
    backend_port: string;
    start_cmd: string;
    stop_cmd: string;
    color: string;
}

const GithubLinks = () => {
    const { user: currentUser } = useAuth();
    const queryClient = useQueryClient();
    const [projectName, setProjectName] = useState('');
    const [githubLink, setGithubLink] = useState('');
    const [uatLabel, setUatLabel] = useState('UAT');
    const [prodLabel, setProdLabel] = useState('PROD');
    const [uatIp, setUatIp] = useState('103.14.121.15');
    const [prodIp, setProdIp] = useState('103.14.123.44');
    const [uatFrontendPort, setUatFrontendPort] = useState('');
    const [uatBackendPort, setUatBackendPort] = useState('');
    const [prodFrontendPort, setProdFrontendPort] = useState('');
    const [prodBackendPort, setProdBackendPort] = useState('');
    const [uatStartCmd, setUatStartCmd] = useState('');
    const [uatStopCmd, setUatStopCmd] = useState('');
    const [prodStartCmd, setProdStartCmd] = useState('');
    const [prodStopCmd, setProdStopCmd] = useState('');
    const [notes, setNotes] = useState('');
    const [portConfigs, setPortConfigs] = useState<PortConfig[]>([]);
    const [documents, setDocuments] = useState<any[]>([]);
    const [isAdding, setIsAdding] = useState(false);
    const [editingLink, setEditingLink] = useState<any>(null);
    const [isUploading, setIsUploading] = useState(false);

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
            resetForm();
        }
    });

    const updateLinkMutation = useMutation({
        mutationFn: (link: any) => axios.put(`/github-links/${link.id}`, link),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['github-links'] });
            resetForm();
        }
    });

    const resetForm = () => {
        setProjectName('');
        setGithubLink('');
        setUatLabel('UAT');
        setProdLabel('PROD');
        setUatIp('103.14.121.15');
        setProdIp('103.14.123.44');
        setUatFrontendPort('');
        setUatBackendPort('');
        setProdFrontendPort('');
        setProdBackendPort('');
        setUatStartCmd('');
        setUatStopCmd('');
        setProdStartCmd('');
        setProdStopCmd('');
        setNotes('');
        setPortConfigs([]);
        setDocuments([]);
        setIsAdding(false);
        setEditingLink(null);
        setIsUploading(false);
    };

    const handleEdit = (link: any) => {
        setEditingLink(link);
        setProjectName(link.project_name);
        setGithubLink(link.github_link);
        setUatLabel(link.uat_label || 'UAT');
        setProdLabel(link.prod_label || 'PROD');
        setUatIp(link.uat_ip || '103.14.121.15');
        setProdIp(link.prod_ip || '103.14.123.44');
        setUatFrontendPort(link.uat_frontend_port || '');
        setUatBackendPort(link.uat_backend_port || '');
        setProdFrontendPort(link.prod_frontend_port || '');
        setProdBackendPort(link.prod_backend_port || '');
        setUatStartCmd(link.uat_start_cmd || '');
        setUatStopCmd(link.uat_stop_cmd || '');
        setProdStartCmd(link.prod_start_cmd || '');
        setProdStopCmd(link.prod_stop_cmd || '');
        setNotes(link.notes || '');
        setPortConfigs(link.port_configs || []);
        setDocuments(link.documents || []);
        setIsAdding(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!projectName || !githubLink) return;

        const linkData = {
            project_name: projectName,
            github_link: githubLink,
            uat_label: uatLabel,
            prod_label: prodLabel,
            uat_ip: uatIp,
            prod_ip: prodIp,
            uat_frontend_port: uatFrontendPort,
            uat_backend_port: uatBackendPort,
            prod_frontend_port: prodFrontendPort,
            prod_backend_port: prodBackendPort,
            uat_start_cmd: uatStartCmd,
            uat_stop_cmd: uatStopCmd,
            prod_start_cmd: prodStartCmd,
            prod_stop_cmd: prodStopCmd,
            notes: notes,
            port_configs: portConfigs,
            documents: documents
        };

        if (editingLink) {
            updateLinkMutation.mutate({ ...linkData, id: editingLink.id });
        } else {
            createLinkMutation.mutate(linkData);
        }
    };

    const addPortConfig = () => {
        const newConfig: PortConfig = {
            name: 'UAT',
            ip: '103.14.121.15',
            frontend_port: '',
            backend_port: '',
            start_cmd: '',
            stop_cmd: '',
            color: 'violet'
        };
        setPortConfigs([...portConfigs, newConfig]);
    };

    const removePortConfig = (index: number) => {
        setPortConfigs(portConfigs.filter((_, i) => i !== index));
    };

    const updatePortConfig = (index: number, field: keyof PortConfig, value: string) => {
        const updated = [...portConfigs];
        updated[index] = { ...updated[index], [field]: value };
        setPortConfigs(updated);
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        setIsUploading(true);
        const formData = new FormData();
        for (let i = 0; i < files.length; i++) {
            formData.append('documents', files[i]);
        }

        try {
            const res = await axios.post('/github-links/upload-documents', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setDocuments([...documents, ...res.data]);
        } catch (err) {
            console.error('Upload failed:', err);
            alert('Failed to upload documents');
        } finally {
            setIsUploading(false);
        }
    };

    const removeDocument = (index: number) => {
        setDocuments(documents.filter((_, i) => i !== index));
    };

    if (isLoading) return <div className="p-6 text-center text-gray-500">Loading links...</div>;

    const envLabelOptions = ['UAT', 'PROD'];

    return (
        <div className="p-6 max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center space-x-3">
                    <div className="p-2 bg-gray-900 text-white rounded-lg shadow-lg">
                        <Github size={24} />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">GitHub Projects</h1>
                        <p className="text-sm text-gray-500">Manage repository links and deployment ports</p>
                    </div>
                </div>
                <button
                    onClick={() => {
                        if (isAdding) resetForm();
                        else setIsAdding(true);
                    }}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all shadow-sm ${isAdding ? 'bg-gray-100 text-gray-600 hover:bg-gray-200' : 'bg-primary text-white hover:bg-primary/90'
                        }`}
                >
                    {isAdding ? <X size={20} /> : <Plus size={20} />}
                    <span>{isAdding ? 'Cancel' : 'Add Project'}</span>
                </button>
            </div>

            {isAdding && (
                <div className="mb-8 bg-white p-6 rounded-xl border border-gray-200 shadow-xl animate-in fade-in slide-in-from-top-4 duration-300">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl font-bold text-gray-800">
                            {editingLink ? `Edit ${editingLink.project_name}` : 'New GitHub Project'}
                        </h2>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-1.5">
                                <label className="text-sm font-semibold text-gray-700">Project Name</label>
                                <input
                                    type="text"
                                    className="w-full border border-gray-200 rounded-lg p-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm"
                                    placeholder="e.g. ProductFlow Admin"
                                    value={projectName}
                                    onChange={e => setProjectName(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-semibold text-gray-700">GitHub URL</label>
                                <input
                                    type="url"
                                    className="w-full border border-gray-200 rounded-lg p-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm"
                                    placeholder="https://github.com/..."
                                    value={githubLink}
                                    onChange={e => setGithubLink(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-gray-100">
                            {/* Box 1 - Environment */}
                            <div className="space-y-4">
                                <div className="flex items-center space-x-2">
                                    <div className="w-2 h-2 rounded-full bg-indigo-500"></div>
                                    <select
                                        className="bg-transparent border-b border-indigo-200 focus:border-indigo-500 outline-none text-sm font-bold text-indigo-600 uppercase tracking-wider py-0.5 w-full cursor-pointer hover:bg-indigo-50/50"
                                        value={uatLabel}
                                        onChange={e => setUatLabel(e.target.value)}
                                    >
                                        {envLabelOptions.map(opt => <option key={opt} value={opt}>{opt} ENVIRONMENT</option>)}
                                    </select>
                                </div>
                                <div className="grid grid-cols-2 gap-4 bg-indigo-50/30 p-4 rounded-lg shadow-sm border border-indigo-100/50">
                                    <div className="space-y-1 col-span-2">
                                        <label className="text-xs font-semibold text-gray-500 italic">Server IP</label>
                                        <select
                                            className="w-full bg-white border border-indigo-100 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-mono"
                                            value={uatIp}
                                            onChange={e => setUatIp(e.target.value)}
                                        >
                                            <option value="103.14.121.15">103.14.121.15</option>
                                            <option value="103.14.123.44">103.14.123.44</option>
                                        </select>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs font-semibold text-gray-500 italic">Frontend Port</label>
                                        <input
                                            type="text"
                                            className="w-full bg-white border border-indigo-100 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-mono"
                                            placeholder="3000"
                                            value={uatFrontendPort}
                                            onChange={e => setUatFrontendPort(e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs font-semibold text-gray-500 italic">Backend Port</label>
                                        <input
                                            type="text"
                                            className="w-full bg-white border border-indigo-100 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-mono"
                                            placeholder="8000"
                                            value={uatBackendPort}
                                            onChange={e => setUatBackendPort(e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-1 col-span-2">
                                        <label className="text-xs font-semibold text-gray-500 italic">Start Command</label>
                                        <input
                                            type="text"
                                            className="w-full bg-white border border-indigo-100 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-mono"
                                            placeholder="pm2 start..."
                                            value={uatStartCmd}
                                            onChange={e => setUatStartCmd(e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-1 col-span-2">
                                        <label className="text-xs font-semibold text-gray-500 italic">Stop Command</label>
                                        <input
                                            type="text"
                                            className="w-full bg-white border border-indigo-100 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-mono"
                                            placeholder="pm2 stop..."
                                            value={uatStopCmd}
                                            onChange={e => setUatStopCmd(e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Box 2 - Environment */}
                            <div className="space-y-4">
                                <div className="flex items-center space-x-2">
                                    <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                                    <select
                                        className="bg-transparent border-b border-emerald-200 focus:border-emerald-500 outline-none text-sm font-bold text-emerald-600 uppercase tracking-wider py-0.5 w-full cursor-pointer hover:bg-emerald-50/50"
                                        value={prodLabel}
                                        onChange={e => setProdLabel(e.target.value)}
                                    >
                                        {envLabelOptions.map(opt => <option key={opt} value={opt}>{opt} ENVIRONMENT</option>)}
                                    </select>
                                </div>
                                <div className="grid grid-cols-2 gap-4 bg-emerald-50/30 p-4 rounded-lg shadow-sm border border-emerald-100/50">
                                    <div className="space-y-1 col-span-2">
                                        <label className="text-xs font-semibold text-gray-500 italic">Server IP</label>
                                        <select
                                            className="w-full bg-white border border-emerald-100 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all font-mono"
                                            value={prodIp}
                                            onChange={e => setProdIp(e.target.value)}
                                        >
                                            <option value="103.14.121.15">103.14.121.15</option>
                                            <option value="103.14.123.44">103.14.123.44</option>
                                        </select>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs font-semibold text-gray-500 italic">Frontend Port</label>
                                        <input
                                            type="text"
                                            className="w-full bg-white border border-emerald-100 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all font-mono"
                                            placeholder="3001"
                                            value={prodFrontendPort}
                                            onChange={e => setProdFrontendPort(e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs font-semibold text-gray-500 italic">Backend Port</label>
                                        <input
                                            type="text"
                                            className="w-full bg-white border border-emerald-100 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all font-mono"
                                            placeholder="8001"
                                            value={prodBackendPort}
                                            onChange={e => setProdBackendPort(e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-1 col-span-2">
                                        <label className="text-xs font-semibold text-gray-500 italic">Start Command</label>
                                        <input
                                            type="text"
                                            className="w-full bg-white border border-emerald-100 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all font-mono"
                                            placeholder="pm2 start..."
                                            value={prodStartCmd}
                                            onChange={e => setProdStartCmd(e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-1 col-span-2">
                                        <label className="text-xs font-semibold text-gray-500 italic">Stop Command</label>
                                        <input
                                            type="text"
                                            className="w-full bg-white border border-emerald-100 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all font-mono"
                                            placeholder="pm2 stop..."
                                            value={prodStopCmd}
                                            onChange={e => setProdStopCmd(e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Additional Environments */}
                            {portConfigs.map((config, index) => (
                                <div key={index} className="space-y-4 relative group">
                                    <button
                                        type="button"
                                        onClick={() => removePortConfig(index)}
                                        className="absolute -top-1 right-0 p-1 text-gray-400 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                                        title="Remove environment"
                                    >
                                        <Trash2 size={16} />
                                    </button>

                                    <div className="flex items-center space-x-2">
                                        <div className="w-2 h-2 rounded-full bg-violet-500"></div>
                                        <select
                                            className="bg-transparent border-b border-violet-200 focus:border-violet-500 outline-none text-sm font-bold text-violet-600 uppercase tracking-wider py-0.5 w-full cursor-pointer hover:bg-violet-50/50"
                                            value={config.name}
                                            onChange={e => updatePortConfig(index, 'name', e.target.value)}
                                        >
                                            {envLabelOptions.map(opt => <option key={opt} value={opt}>{opt} ENVIRONMENT</option>)}
                                        </select>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4 bg-violet-50/30 p-4 rounded-lg shadow-sm border border-violet-100/50">
                                        <div className="space-y-1 col-span-2">
                                            <label className="text-xs font-semibold text-gray-500 italic">Server IP</label>
                                            <select
                                                className="w-full bg-white border border-violet-100 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all font-mono"
                                                value={config.ip}
                                                onChange={e => updatePortConfig(index, 'ip', e.target.value)}
                                            >
                                                <option value="103.14.121.15">103.14.121.15</option>
                                                <option value="103.14.123.44">103.14.123.44</option>
                                            </select>
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-xs font-semibold text-gray-500 italic">Frontend Port</label>
                                            <input
                                                type="text"
                                                className="w-full bg-white border border-violet-100 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all font-mono"
                                                value={config.frontend_port}
                                                onChange={e => updatePortConfig(index, 'frontend_port', e.target.value)}
                                                placeholder="3000"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-xs font-semibold text-gray-500 italic">Backend Port</label>
                                            <input
                                                type="text"
                                                className="w-full bg-white border border-violet-100 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all font-mono"
                                                value={config.backend_port}
                                                onChange={e => updatePortConfig(index, 'backend_port', e.target.value)}
                                                placeholder="8000"
                                            />
                                        </div>
                                        <div className="space-y-1 col-span-2">
                                            <label className="text-xs font-semibold text-gray-500 italic">Start Command</label>
                                            <input
                                                type="text"
                                                className="w-full bg-white border border-violet-100 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all font-mono"
                                                value={config.start_cmd}
                                                onChange={e => updatePortConfig(index, 'start_cmd', e.target.value)}
                                                placeholder="pm2 start..."
                                            />
                                        </div>
                                        <div className="space-y-1 col-span-2">
                                            <label className="text-xs font-semibold text-gray-500 italic">Stop Command</label>
                                            <input
                                                type="text"
                                                className="w-full bg-white border border-violet-100 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all font-mono"
                                                value={config.stop_cmd}
                                                onChange={e => updatePortConfig(index, 'stop_cmd', e.target.value)}
                                                placeholder="pm2 stop..."
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}

                            {/* Add Environment Button Slot */}
                            <div className="flex items-center justify-center p-8 bg-gray-50/50 rounded-xl border-2 border-dashed border-gray-100 hover:border-primary/30 hover:bg-primary/5 transition-all group cursor-pointer" onClick={addPortConfig}>
                                <div className="flex flex-col items-center space-y-2 text-gray-400 group-hover:text-primary transition-colors">
                                    <Plus size={32} />
                                    <span className="text-sm font-bold uppercase tracking-widest">Add Port config</span>
                                </div>
                            </div>
                        </div>

                        <div className="pt-6 border-t border-gray-100 flex flex-col md:flex-row gap-6">
                            <div className="flex-1 space-y-1">
                                <label className="text-sm font-bold text-gray-700 uppercase tracking-wider">Project Notes</label>
                                <textarea
                                    className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all min-h-[120px]"
                                    placeholder="Add any additional notes about this project, credentials, or setup instructions..."
                                    value={notes}
                                    onChange={e => setNotes(e.target.value)}
                                />
                            </div>
                            <div className="w-full md:w-1/3 space-y-3">
                                <label className="text-sm font-bold text-gray-700 uppercase tracking-wider flex items-center justify-between">
                                    Documents
                                    <span className="text-[10px] text-gray-400 font-normal normal-case">Max 5 files (20MB)</span>
                                </label>

                                <div className="space-y-2">
                                    {documents.map((doc, idx) => (
                                        <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 border border-gray-100 rounded-lg group">
                                            <div className="flex items-center space-x-2 truncate">
                                                <FileText size={16} className="text-violet-500" />
                                                <span className="text-xs font-medium text-gray-700 truncate">{doc.name}</span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => removeDocument(idx)}
                                                className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                                            >
                                                <X size={14} />
                                            </button>
                                        </div>
                                    ))}

                                    <label className={`flex flex-col items-center justify-center p-4 bg-white border-2 border-dashed rounded-lg transition-all cursor-pointer hover:bg-violet-50/30 ${isUploading ? 'border-violet-300 opacity-50' : 'border-gray-200 hover:border-violet-300'}`}>
                                        <Upload size={20} className={isUploading ? 'animate-bounce text-violet-500' : 'text-gray-400'} />
                                        <span className="mt-2 text-[11px] font-bold text-gray-500 uppercase tracking-wider">{isUploading ? 'Uploading...' : 'Upload Docs'}</span>
                                        <input
                                            type="file"
                                            className="hidden"
                                            multiple
                                            onChange={handleFileUpload}
                                            disabled={isUploading}
                                        />
                                    </label>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end space-x-3 pt-6 border-t border-gray-100">
                            <button
                                type="button"
                                onClick={resetForm}
                                className="px-6 py-2.5 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={createLinkMutation.isPending || updateLinkMutation.isPending}
                                className="bg-primary text-white px-10 py-2.5 rounded-lg hover:bg-primary/90 transition-all shadow-md disabled:opacity-50 font-bold tracking-tight"
                            >
                                {createLinkMutation.isPending || updateLinkMutation.isPending ? 'Saving...' : (editingLink ? 'Update Project' : 'Save Project')}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50/80 border-b border-gray-200">
                            <tr>
                                {isArchitectOrLead && (
                                    <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-widest">User</th>
                                )}
                                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-widest">Project</th>
                                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-widest">GitHub Link</th>
                                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-widest bg-indigo-50/20 text-center">UAT Info</th>
                                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-widest bg-emerald-50/20 text-center">Prod Info</th>
                                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-widest bg-gray-50 text-center">Notes</th>
                                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-widest text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {(!links || links.length === 0) ? (
                                <tr>
                                    <td colSpan={isArchitectOrLead ? 7 : 6} className="px-6 py-24 text-center text-gray-500 italic">
                                        <div className="flex flex-col items-center space-y-2">
                                            <Github size={40} className="text-gray-200" />
                                            <span>No GitHub projects found</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                links.map((link: any) => (
                                    <tr key={link.id} className="hover:bg-gray-50/50 transition-colors text-sm group">
                                        {isArchitectOrLead && (
                                            <td className="px-6 py-5 whitespace-nowrap">
                                                <Link
                                                    to={`/github-links/${link.id}`}
                                                    className="flex items-center space-x-3 group/user hover:opacity-80 transition-all"
                                                >
                                                    <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary border border-primary/20 group-hover/user:border-primary/40 group-hover/user:bg-primary/20 transition-all">
                                                        {link.user_name?.charAt(0) || <User size={14} />}
                                                    </div>
                                                    <span className="font-semibold text-gray-900 tracking-tight group-hover/user:text-primary transition-colors">{link.user_name}</span>
                                                </Link>
                                            </td>
                                        )}
                                        <td className="px-6 py-5">
                                            <Link to={`/github-links/${link.id}`} className="font-bold text-gray-900 hover:text-primary transition-colors hover:underline">
                                                {link.project_name}
                                            </Link>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="flex items-center space-x-2 text-primary hover:text-primary/80">
                                                <Github size={16} className="flex-shrink-0" />
                                                <a
                                                    href={link.github_link}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="font-medium truncate max-w-[180px] hover:underline"
                                                >
                                                    {link.github_link.replace('https://github.com/', '')}
                                                </a>
                                            </div>
                                        </td>
                                        <td className="px-6 py-5 text-center bg-indigo-50/5">
                                            <div className="flex flex-col items-center space-y-0.5">
                                                <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-tighter mb-1">{link.uat_label || 'UAT'}: {link.uat_ip || '103.14.121.15'}</span>
                                                <span className="text-xs font-black text-indigo-700 font-mono tracking-tighter">{link.uat_frontend_port || '-'}</span>
                                                <div className="h-px w-4 bg-indigo-100"></div>
                                                <span className="text-xs font-black text-indigo-700 font-mono tracking-tighter">{link.uat_backend_port || '-'}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-5 text-center bg-emerald-50/5">
                                            <div className="flex flex-col items-center space-y-0.5">
                                                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-tighter mb-1">{link.prod_label || 'PROD'}: {link.prod_ip || '103.14.123.44'}</span>
                                                <span className="text-xs font-black text-emerald-700 font-mono tracking-tighter">{link.prod_frontend_port || '-'}</span>
                                                <div className="h-px w-4 bg-emerald-100"></div>
                                                <span className="text-xs font-black text-emerald-700 font-mono tracking-tighter">{link.prod_backend_port || '-'}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="text-xs text-gray-600 max-w-[200px] line-clamp-3 italic">
                                                {link.notes || <span className="text-gray-300">No notes</span>}
                                            </div>
                                        </td>
                                        <td className="px-6 py-5 text-right">
                                            <div className="flex items-center justify-end space-x-4">
                                                {(currentUser?.id === link.user_id || isArchitectOrLead) && (
                                                    <button
                                                        onClick={() => handleEdit(link)}
                                                        className="text-gray-400 hover:text-indigo-600 transition-colors p-1.5 hover:bg-indigo-50 rounded-lg"
                                                        title="Edit project"
                                                    >
                                                        <Edit2 size={16} />
                                                    </button>
                                                )}
                                                <a
                                                    href={link.github_link}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center space-x-1.5 text-gray-400 hover:text-primary transition-colors p-1.5 hover:bg-primary/5 rounded-lg"
                                                    title="Open in GitHub"
                                                >
                                                    <ExternalLink size={16} />
                                                </a>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default GithubLinks;
