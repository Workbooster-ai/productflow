
import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Home, Grid, ListTodo, Users, LogOut, MessageCircleQuestion, Github, BarChart3, Network } from 'lucide-react';
import clsx from 'clsx';

const Layout = () => {
    const { user, logout } = useAuth();
    const location = useLocation();

    const navItems = [
        { label: 'Dashboard', path: '/', icon: Home, roles: ['architect', 'lead', 'developer', 'client', 'tester'] },
        { label: 'Products', path: '/products', icon: Grid, roles: ['architect', 'lead', 'developer', 'tester'] },
        { label: 'Tasks', path: '/tasks', icon: ListTodo, roles: ['architect', 'lead', 'developer', 'client', 'tester'] },
        { label: 'Team', path: '/users', icon: Users, roles: ['architect', 'lead', 'developer', 'tester'] },
        { label: 'Doubts', path: '/doubts', icon: MessageCircleQuestion, roles: ['architect', 'lead', 'developer', 'tester'] },
        { label: 'GitHub Links', path: '/github-links', icon: Github, roles: ['architect', 'lead', 'developer', 'tester'] },
        { label: 'Task Assign', path: '/task-assign', icon: ListTodo, roles: ['architect', 'lead', 'developer', 'tester'] },
        { label: 'Team Board', path: '/team-board', icon: ListTodo, roles: ['architect', 'lead', 'developer', 'tester'] },
        { label: 'Reports', path: '/reports', icon: BarChart3, roles: ['architect', 'lead', 'developer', 'tester'] },
        { label: 'Ports', path: '/ports', icon: Network, roles: ['architect', 'lead', 'developer', 'tester'] },
    ];

    return (
        <div className="flex h-screen bg-gray-100">
            {/* Sidebar */}
            <div className="w-64 bg-primary text-white flex flex-col">
                <div className="px-6 py-4">
                    <h1 className="text-2xl font-bold tracking-wider">ProductFlow</h1>
                    <span className="text-xs text-indigo-200">Architect-Centric Execution</span>
                </div>

                <nav className="flex-1 px-4 space-y-0.5 overflow-y-auto min-h-0">
                    {navItems.map((item) => {
                        if (!item.roles.includes(user?.role || '')) return null;
                        const Icon = item.icon;
                        const isActive = location.pathname === item.path;
                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={clsx(
                                    "flex items-center space-x-3 px-4 py-2 rounded-lg transition-colors",
                                    isActive ? "bg-accent text-white" : "text-gray-400 hover:bg-secondary hover:text-white"
                                )}
                            >
                                <Icon size={18} />
                                <span className="text-sm">{item.label}</span>
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-3 border-t border-gray-700">
                    <div className="flex items-center space-x-3 mb-2">
                        <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-sm font-bold">
                            {user?.name.charAt(0)}
                        </div>
                        <div>
                            <p className="text-sm font-medium">{user?.name}</p>
                            <p className="text-xs text-gray-400 capitalize">{user?.role}</p>
                        </div>
                    </div>
                    <button
                        onClick={logout}
                        className="flex items-center space-x-2 text-gray-400 hover:text-white w-full px-2 py-1 rounded hover:bg-red-500/10 hover:text-red-400 transition-colors"
                    >
                        <LogOut size={16} />
                        <span className="text-sm">Sign Out</span>
                    </button>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 overflow-auto">
                <header className="bg-white shadow-sm p-4 flex justify-between items-center">
                    <h2 className="text-xl font-semibold text-gray-800">
                        {navItems.find(i => i.path === location.pathname)?.label || 'ProductFlow'}
                    </h2>
                    {/* Breadcrumbs or Actions can go here */}
                </header>
                <main className="p-6">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default Layout;
