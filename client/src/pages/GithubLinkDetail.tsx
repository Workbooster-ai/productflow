import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from '../api/axios';
import { Github, ArrowLeft, Edit2, X, ExternalLink, Globe, Terminal, StickyNote, User, Plus, Trash2, FileText, Upload, Download } from 'lucide-react';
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

const GithubLinkDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user: currentUser } = useAuth();
    const queryClient = useQueryClient();
    const [isEditing, setIsEditing] = useState(false);

    // Form state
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
    const [isUploading, setIsUploading] = useState(false);

    const isArchitectOrLead = currentUser?.role === 'architect' || currentUser?.role === 'lead';

    const { data: link, isLoading, isError } = useQuery({
        queryKey: ['github-link', id],
        queryFn: async () => {
            const res = await axios.get(`/github-links/${id}`);
            return res.data;
        }
    });

    useEffect(() => {
        if (link) {
            setProjectName(link.project_name);
            setGithubLink(link.github_link || '');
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
        }
    }, [link]);

    const updateLinkMutation = useMutation({
        mutationFn: (updatedData: any) => axios.put(`/github-links/${id}`, updatedData),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['github-link', id] });
            queryClient.invalidateQueries({ queryKey: ['github-links'] });
            setIsEditing(false);
        }
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const data = {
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
        updateLinkMutation.mutate(data);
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

    if (isLoading) return <div className="p-10 text-center text-gray-500 italic">Loading project details...</div>;
    if (isError || !link) return <div className="p-10 text-center text-red-500 font-bold">Failed to load project details.</div>;

    const canEdit = currentUser?.id === link.user_id || isArchitectOrLead;
    const envLabelOptions = ['UAT', 'PROD'];

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            {/* Header / Breadcrumb */}
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                    <button
                        onClick={() => navigate('/github-links')}
                        className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500"
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <div className="flex items-center space-x-3">
                        <div className="p-2 bg-gray-900 text-white rounded-lg shadow-sm">
                            <Github size={24} />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">{link.project_name}</h1>
                            <div className="flex items-center space-x-2 text-sm text-gray-500">
                                <Link to="/github-links" className="hover:text-primary underline">GitHub Projects</Link>
                                <span>/</span>
                                <span>Detail</span>
                            </div>
                        </div>
                    </div>
                </div>

                {canEdit && !isEditing && (
                    <button
                        onClick={() => setIsEditing(true)}
                        className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90 transition-all flex items-center space-x-2 shadow-sm"
                    >
                        <Edit2 size={18} />
                        <span>Edit Project</span>
                    </button>
                )}
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                {isEditing ? (
                    <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-8">
                        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                            <h2 className="text-xl font-bold text-gray-800">Edit Project Configuration</h2>
                            <button type="button" onClick={() => setIsEditing(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                                <X size={24} />
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-1.5">
                                <label className="text-sm font-semibold text-gray-700">Project Name</label>
                                <input
                                    type="text"
                                    className="w-full border border-gray-200 rounded-lg p-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm"
                                    value={projectName}
                                    onChange={e => setProjectName(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-semibold text-gray-700">GitHub Link</label>
                                <input
                                    type="url"
                                    className="w-full border border-gray-200 rounded-lg p-3 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-sm"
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
                                        <input type="text" className="w-full bg-white border border-indigo-100 rounded-lg p-2.5 text-sm outline-none font-mono" value={uatFrontendPort} onChange={e => setUatFrontendPort(e.target.value)} />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs font-semibold text-gray-500 italic">Backend Port</label>
                                        <input type="text" className="w-full bg-white border border-indigo-100 rounded-lg p-2.5 text-sm outline-none font-mono" value={uatBackendPort} onChange={e => setUatBackendPort(e.target.value)} />
                                    </div>
                                    <div className="space-y-1 col-span-2">
                                        <label className="text-xs font-semibold text-gray-500 italic">Start Command</label>
                                        <input type="text" className="w-full bg-white border border-indigo-100 rounded-lg p-2.5 text-sm outline-none font-mono" value={uatStartCmd} onChange={e => setUatStartCmd(e.target.value)} />
                                    </div>
                                    <div className="space-y-1 col-span-2">
                                        <label className="text-xs font-semibold text-gray-500 italic">Stop Command</label>
                                        <input type="text" className="w-full bg-white border border-indigo-100 rounded-lg p-2.5 text-sm outline-none font-mono" value={uatStopCmd} onChange={e => setUatStopCmd(e.target.value)} />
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
                                        <input type="text" className="w-full bg-white border border-emerald-100 rounded-lg p-2.5 text-sm outline-none font-mono" value={prodFrontendPort} onChange={e => setProdFrontendPort(e.target.value)} />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs font-semibold text-gray-500 italic">Backend Port</label>
                                        <input type="text" className="w-full bg-white border border-emerald-100 rounded-lg p-2.5 text-sm outline-none font-mono" value={prodBackendPort} onChange={e => setProdBackendPort(e.target.value)} />
                                    </div>
                                    <div className="space-y-1 col-span-2">
                                        <label className="text-xs font-semibold text-gray-500 italic">Start Command</label>
                                        <input type="text" className="w-full bg-white border border-emerald-100 rounded-lg p-2.5 text-sm outline-none font-mono" value={prodStartCmd} onChange={e => setProdStartCmd(e.target.value)} />
                                    </div>
                                    <div className="space-y-1 col-span-2">
                                        <label className="text-xs font-semibold text-gray-500 italic">Stop Command</label>
                                        <input type="text" className="w-full bg-white border border-emerald-100 rounded-lg p-2.5 text-sm outline-none font-mono" value={prodStopCmd} onChange={e => setProdStopCmd(e.target.value)} />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Additional Port Configurations */}
                        <div className="pt-8 border-t border-gray-100 space-y-6">
                            <div className="flex items-center justify-between">
                                <h3 className="text-lg font-bold text-gray-800 flex items-center space-x-2">
                                    <Globe size={20} className="text-primary" />
                                    <span>Additional Environments</span>
                                </h3>
                                <button
                                    type="button"
                                    onClick={addPortConfig}
                                    className="flex items-center space-x-2 bg-primary/10 text-primary px-4 py-2 rounded-lg hover:bg-primary/20 transition-all text-sm font-bold"
                                >
                                    <Plus size={18} />
                                    <span>Add Environment</span>
                                </button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                {portConfigs.map((config, index) => (
                                    <div key={index} className="space-y-4 p-5 bg-gray-50 border border-gray-200 rounded-xl relative group">
                                        <button
                                            type="button"
                                            onClick={() => removePortConfig(index)}
                                            className="absolute top-4 right-4 p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-all opacity-0 group-hover:opacity-100"
                                        >
                                            <Trash2 size={16} />
                                        </button>

                                        <div className="flex items-center space-x-3 pr-8">
                                            <div className="w-2 h-2 rounded-full bg-violet-500"></div>
                                            <select
                                                className="bg-transparent border-b border-violet-200 focus:border-violet-500 outline-none text-sm font-bold text-violet-600 uppercase tracking-wider py-0.5 w-full cursor-pointer hover:bg-violet-50/50"
                                                value={config.name}
                                                onChange={e => updatePortConfig(index, 'name', e.target.value)}
                                            >
                                                {envLabelOptions.map(opt => <option key={opt} value={opt}>{opt} ENVIRONMENT</option>)}
                                            </select>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4 bg-white p-4 rounded-lg border border-gray-100 shadow-sm">
                                            <div className="space-y-1 col-span-2">
                                                <label className="text-xs font-semibold text-gray-500 italic">Server IP</label>
                                                <select
                                                    className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all font-mono"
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
                                                    className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-sm outline-none font-mono focus:ring-2 focus:ring-primary/20"
                                                    value={config.frontend_port}
                                                    onChange={e => updatePortConfig(index, 'frontend_port', e.target.value)}
                                                    placeholder="3000"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs font-semibold text-gray-500 italic">Backend Port</label>
                                                <input
                                                    type="text"
                                                    className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-sm outline-none font-mono focus:ring-2 focus:ring-primary/20"
                                                    value={config.backend_port}
                                                    onChange={e => updatePortConfig(index, 'backend_port', e.target.value)}
                                                    placeholder="8000"
                                                />
                                            </div>
                                            <div className="space-y-1 col-span-2">
                                                <label className="text-xs font-semibold text-gray-500 italic">Start Command</label>
                                                <input
                                                    type="text"
                                                    className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-sm outline-none font-mono focus:ring-2 focus:ring-primary/20"
                                                    value={config.start_cmd}
                                                    onChange={e => updatePortConfig(index, 'start_cmd', e.target.value)}
                                                    placeholder="pm2 start..."
                                                />
                                            </div>
                                            <div className="space-y-1 col-span-2">
                                                <label className="text-xs font-semibold text-gray-500 italic">Stop Command</label>
                                                <input
                                                    type="text"
                                                    className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-sm outline-none font-mono focus:ring-2 focus:ring-primary/20"
                                                    value={config.stop_cmd}
                                                    onChange={e => updatePortConfig(index, 'stop_cmd', e.target.value)}
                                                    placeholder="pm2 stop..."
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                {portConfigs.length === 0 && (
                                    <div className="col-span-2 border-2 border-dashed border-gray-200 rounded-xl p-8 text-center bg-gray-50/30">
                                        <p className="text-gray-400 text-sm italic">No additional environments configured.</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="pt-6 border-t border-gray-100 flex flex-col md:flex-row gap-6">
                            <div className="flex-1 space-y-1">
                                <label className="text-sm font-bold text-gray-700 uppercase tracking-wider block mb-2">Project Notes</label>
                                <textarea
                                    className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all min-h-[150px]"
                                    value={notes}
                                    onChange={e => setNotes(e.target.value)}
                                    placeholder="Credentials, special deployment steps, etc..."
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
                            <button type="button" onClick={() => setIsEditing(false)} className="px-6 py-2.5 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">Cancel</button>
                            <button type="submit" disabled={updateLinkMutation.isPending} className="bg-primary text-white px-8 py-2.5 rounded-lg hover:bg-primary/90 transition-all shadow-md disabled:opacity-50 font-bold">
                                {updateLinkMutation.isPending ? 'Saving...' : 'Update Configuration'}
                            </button>
                        </div>
                    </form>
                ) : (
                    <div className="p-0">
                        {/* Detail View Header */}
                        <div className="p-6 md:p-8 bg-gray-50/50 border-b border-gray-100">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                <div className="space-y-3">
                                    <div className="flex items-center space-x-2 text-primary font-bold hover:underline group">
                                        <Github size={18} />
                                        <a href={link.github_link} target="_blank" rel="noopener noreferrer" className="text-lg">
                                            {link.github_link.replace('https://github.com/', '')}
                                        </a>
                                        <ExternalLink size={16} className="text-gray-400" />
                                    </div>
                                    <div className="flex items-center space-x-3 text-sm text-gray-500">
                                        <div className="flex items-center space-x-1.5">
                                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary border border-primary/20">
                                                {link.user_name?.charAt(0) || <User size={14} />}
                                            </div>
                                            <span className="font-semibold">{link.user_name}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center space-x-3">
                                    <div className="bg-green-50 text-green-700 px-3 py-1 rounded-full text-xs font-bold flex items-center space-x-1.5 uppercase tracking-wider border border-green-100">
                                        <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
                                        <span>Active</span>
                                    </div>
                                    <div className="text-xs text-gray-400 uppercase tracking-widest font-bold">Project ID: {link.id}</div>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2">
                            {/* Box 1 NODE */}
                            <div className="p-6 md:p-8 border-r border-gray-100 space-y-6">
                                <div className="flex items-center space-x-3">
                                    <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                                        <Globe size={20} />
                                    </div>
                                    <div>
                                        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Environment {link.uat_label || 'UAT'}</h3>
                                        <span className="text-xl font-bold text-gray-900">{link.uat_ip || '103.14.121.15'}</span>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-indigo-50/20 p-4 rounded-xl border border-indigo-50/50">
                                        <span className="block text-[10px] font-bold text-indigo-400 uppercase tracking-widest mb-1">Frontend Port</span>
                                        <span className="text-2xl font-bold text-indigo-900 font-mono tracking-tighter">{link.uat_frontend_port || '—'}</span>
                                    </div>
                                    <div className="bg-indigo-50/20 p-4 rounded-xl border border-indigo-50/50">
                                        <span className="block text-[10px] font-bold text-indigo-400 uppercase tracking-widest mb-1">Backend Port</span>
                                        <span className="text-2xl font-bold text-indigo-900 font-mono tracking-tighter">{link.uat_backend_port || '—'}</span>
                                    </div>
                                </div>

                                <div className="space-y-4 pt-2">
                                    <div>
                                        <div className="flex items-center space-x-2 mb-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                                            <Terminal size={14} className="text-green-500" />
                                            <span>Start Command</span>
                                        </div>
                                        <div className="bg-gray-900 rounded-lg p-4 font-mono text-xs text-green-400 break-all leading-relaxed shadow-inner">
                                            {link.uat_start_cmd || <span className="opacity-30 italic">Not defined</span>}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="flex items-center space-x-2 mb-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                                            <Terminal size={14} className="text-red-500" />
                                            <span>Stop Command</span>
                                        </div>
                                        <div className="bg-gray-900 rounded-lg p-4 font-mono text-xs text-red-400 break-all leading-relaxed shadow-inner">
                                            {link.uat_stop_cmd || <span className="opacity-30 italic">Not defined</span>}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Box 2 NODE */}
                            <div className="p-6 md:p-8 space-y-6">
                                <div className="flex items-center space-x-3">
                                    <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                                        <Globe size={20} />
                                    </div>
                                    <div>
                                        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Environment {link.prod_label || 'PROD'}</h3>
                                        <span className="text-xl font-bold text-gray-900">{link.prod_ip || '103.14.123.44'}</span>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-emerald-50/20 p-4 rounded-xl border border-emerald-50/50">
                                        <span className="block text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-1">Frontend Port</span>
                                        <span className="text-2xl font-bold text-emerald-900 font-mono tracking-tighter">{link.prod_frontend_port || '—'}</span>
                                    </div>
                                    <div className="bg-emerald-50/20 p-4 rounded-xl border border-emerald-50/50">
                                        <span className="block text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-1">Backend Port</span>
                                        <span className="text-2xl font-bold text-emerald-900 font-mono tracking-tighter">{link.prod_backend_port || '—'}</span>
                                    </div>
                                </div>

                                <div className="space-y-4 pt-2">
                                    <div>
                                        <div className="flex items-center space-x-2 mb-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                                            <Terminal size={14} className="text-green-500" />
                                            <span>Start Command</span>
                                        </div>
                                        <div className="bg-gray-900 rounded-lg p-4 font-mono text-xs text-green-400 break-all leading-relaxed shadow-inner">
                                            {link.prod_start_cmd || <span className="opacity-30 italic">Not defined</span>}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="flex items-center space-x-2 mb-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                                            <Terminal size={14} className="text-red-500" />
                                            <span>Stop Command</span>
                                        </div>
                                        <div className="bg-gray-900 rounded-lg p-4 font-mono text-xs text-red-400 break-all leading-relaxed shadow-inner">
                                            {link.prod_stop_cmd || <span className="opacity-30 italic">Not defined</span>}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Additional Environments View Mode */}
                            {portConfigs && portConfigs.map((config, index) => (
                                <div key={index} className={`p-6 md:p-8 space-y-6 ${index % 2 === 0 ? 'border-r' : ''} border-t border-gray-100 bg-gray-50/10`}>
                                    <div className="flex items-center space-x-3">
                                        <div className="p-2 bg-violet-100 text-violet-600 rounded-lg">
                                            <Globe size={20} />
                                        </div>
                                        <div>
                                            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Environment</h3>
                                            <div className="flex flex-col">
                                                <span className="text-xl font-bold text-gray-900">{config.name}</span>
                                                <span className="text-[10px] font-mono font-bold text-violet-600 bg-violet-50 px-2 py-0.5 rounded mt-1 border border-violet-100 w-fit">{config.ip}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="bg-violet-50/30 p-4 rounded-xl border border-violet-100/50">
                                            <span className="block text-[10px] font-bold text-violet-400 uppercase tracking-widest mb-1">Frontend Port</span>
                                            <span className="text-2xl font-bold text-violet-900 font-mono tracking-tighter">{config.frontend_port || '—'}</span>
                                        </div>
                                        <div className="bg-violet-50/30 p-4 rounded-xl border border-violet-100/50">
                                            <span className="block text-[10px] font-bold text-violet-400 uppercase tracking-widest mb-1">Backend Port</span>
                                            <span className="text-2xl font-bold text-violet-900 font-mono tracking-tighter">{config.backend_port || '—'}</span>
                                        </div>
                                    </div>

                                    <div className="space-y-4 pt-2">
                                        <div>
                                            <div className="flex items-center space-x-2 mb-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                                                <Terminal size={14} className="text-green-500" />
                                                <span>Start Command</span>
                                            </div>
                                            <div className="bg-gray-900 rounded-lg p-4 font-mono text-xs text-green-400 break-all leading-relaxed shadow-inner">
                                                {config.start_cmd || <span className="opacity-30 italic">Not defined</span>}
                                            </div>
                                        </div>
                                        <div>
                                            <div className="flex items-center space-x-2 mb-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                                                <Terminal size={14} className="text-red-500" />
                                                <span>Stop Command</span>
                                            </div>
                                            <div className="bg-gray-900 rounded-lg p-4 font-mono text-xs text-red-400 break-all leading-relaxed shadow-inner">
                                                {config.stop_cmd || <span className="opacity-30 italic">Not defined</span>}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Notes & Documents Selection */}
                        <div className="flex flex-col md:flex-row border-t border-gray-100">
                            {/* Notes Section */}
                            <div className="flex-1 p-6 md:p-8 bg-gray-50/30 border-r border-gray-100">
                                <div className="space-y-4">
                                    <div className="flex items-center space-x-2">
                                        <StickyNote size={18} className="text-gray-400" />
                                        <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider">Project Notes & Credentials</h3>
                                    </div>
                                    <div className="bg-white rounded-xl p-6 border border-gray-200 min-h-[120px] text-gray-600 leading-relaxed whitespace-pre-wrap text-sm">
                                        {link.notes || (
                                            <div className="text-gray-300 italic">No notes or special instructions provided for this project.</div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Documents Section */}
                            <div className="w-full md:w-1/3 p-6 md:p-8 bg-gray-50/10">
                                <div className="space-y-4">
                                    <div className="flex items-center space-x-2">
                                        <FileText size={18} className="text-gray-400" />
                                        <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider">Related Documents</h3>
                                    </div>
                                    <div className="space-y-2">
                                        {link.documents && link.documents.length > 0 ? (
                                            link.documents.map((doc: any, idx: number) => (
                                                <a
                                                    key={idx}
                                                    href={axios.defaults.baseURL?.replace('/api', '') + doc.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="flex items-center justify-between p-3 bg-white border border-gray-100 rounded-xl hover:border-primary/30 hover:shadow-sm transition-all group"
                                                >
                                                    <div className="flex items-center space-x-3 truncate">
                                                        <div className="p-2 bg-violet-50 text-violet-500 rounded-lg">
                                                            <FileText size={16} />
                                                        </div>
                                                        <div className="flex flex-col truncate">
                                                            <span className="text-xs font-bold text-gray-700 truncate">{doc.name}</span>
                                                            <span className="text-[10px] text-gray-400">{(doc.size / 1024).toFixed(1)} KB</span>
                                                        </div>
                                                    </div>
                                                    <Download size={16} className="text-gray-300 group-hover:text-primary transition-colors" />
                                                </a>
                                            ))
                                        ) : (
                                            <div className="p-6 text-center border-2 border-dashed border-gray-100 rounded-xl">
                                                <p className="text-xs text-gray-400 italic">No documents attached.</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default GithubLinkDetail;
