import { useQuery } from '@tanstack/react-query';
import axios from '../api/axios';
import { Network, Globe, Search } from 'lucide-react';
import { useState } from 'react';

const Ports = () => {
    const [searchTerm, setSearchTerm] = useState('');

    const { data: links, isLoading } = useQuery({
        queryKey: ['github-links'],
        queryFn: async () => {
            const res = await axios.get('/github-links');
            return res.data;
        }
    });

    const filteredLinks = links?.filter((link: any) =>
        link.project_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        link.user_name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (isLoading) return <div className="p-6 text-center text-gray-500 italic">Loading port deployment report...</div>;

    return (
        <div className="p-6 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                <div className="flex items-center space-x-3">
                    <div className="p-2 bg-indigo-600 text-white rounded-lg shadow-lg shadow-indigo-200">
                        <Network size={24} />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Deployment Ports</h1>
                        <p className="text-sm text-gray-500">Live summary of all environment port assignments</p>
                    </div>
                </div>

                <div className="relative group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-500 transition-colors" size={18} />
                    <input
                        type="text"
                        placeholder="Search projects or members..."
                        className="pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all w-full md:w-80 shadow-sm"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* UAT Environment Dashboard */}
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                            <div className="w-2 h-6 bg-indigo-500 rounded-full"></div>
                            <h2 className="text-lg font-bold text-gray-800 tracking-wide uppercase text-sm">UAT Environment</h2>
                        </div>
                        <span className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-xs font-bold ring-1 ring-indigo-200">STAGING</span>
                    </div>

                    <div className="bg-white rounded-2xl border border-indigo-100 shadow-sm overflow-hidden">
                        <table className="w-full text-left">
                            <thead className="bg-indigo-50/50 border-b border-indigo-100">
                                <tr>
                                    <th className="px-6 py-4 text-[10px] font-black text-indigo-900 uppercase tracking-widest">Project / Lead</th>
                                    <th className="px-6 py-4 text-[10px] font-black text-indigo-900 uppercase tracking-widest text-center">Frontend</th>
                                    <th className="px-6 py-4 text-[10px] font-black text-indigo-900 uppercase tracking-widest text-center">Backend</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-indigo-50">
                                {filteredLinks?.map((link: any) => (
                                    <tr key={link.id} className="hover:bg-indigo-50/20 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col">
                                                <span className="text-sm font-bold text-gray-900">{link.project_name}</span>
                                                <span className="text-xs text-gray-400 italic">@{link.user_name}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-white border border-indigo-100 text-indigo-600 text-xs font-mono font-bold shadow-sm">
                                                {link.uat_frontend_port || '-'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-gray-900 text-indigo-300 text-xs font-mono font-bold shadow-md">
                                                {link.uat_backend_port || '-'}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Production Environment Dashboard */}
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                            <div className="w-2 h-6 bg-emerald-500 rounded-full"></div>
                            <h2 className="text-lg font-bold text-gray-800 tracking-wide uppercase text-sm">Production Environment</h2>
                        </div>
                        <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold ring-1 ring-emerald-200">LIVE</span>
                    </div>

                    <div className="bg-white rounded-2xl border border-emerald-100 shadow-sm overflow-hidden">
                        <table className="w-full text-left">
                            <thead className="bg-emerald-50/50 border-b border-emerald-100">
                                <tr>
                                    <th className="px-6 py-4 text-[10px] font-black text-emerald-900 uppercase tracking-widest">Project / Lead</th>
                                    <th className="px-6 py-4 text-[10px] font-black text-emerald-900 uppercase tracking-widest text-center">Frontend</th>
                                    <th className="px-6 py-4 text-[10px] font-black text-emerald-900 uppercase tracking-widest text-center">Backend</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-emerald-50">
                                {filteredLinks?.map((link: any) => (
                                    <tr key={link.id} className="hover:bg-emerald-50/20 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col">
                                                <span className="text-sm font-bold text-gray-900">{link.project_name}</span>
                                                <span className="text-xs text-gray-400 italic">@{link.user_name}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-white border border-emerald-100 text-emerald-600 text-xs font-mono font-bold shadow-sm">
                                                {link.prod_frontend_port || '-'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-gray-900 text-emerald-300 text-xs font-mono font-bold shadow-md">
                                                {link.prod_backend_port || '-'}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <div className="mt-8 p-4 bg-gray-50 rounded-xl border border-gray-200 flex items-center space-x-4">
                <div className="p-2 bg-white rounded-lg shadow-sm">
                    <Globe size={20} className="text-gray-400" />
                </div>
                <p className="text-sm text-gray-500">
                    Ports are managed in the <span className="font-bold text-gray-700">GitHub Links</span> page. This dashboard provides a read-only list for quick reference by team leads and architects.
                </p>
            </div>
        </div>
    );
};

export default Ports;
