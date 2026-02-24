import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Settings, History, Bot, Zap } from 'lucide-react';

const links = [
    { to: '/', icon: LayoutDashboard, label: 'Generate' },
    { to: '/history', icon: History, label: 'History' },
    { to: '/settings', icon: Settings, label: 'Settings' },
];

export default function Sidebar() {
    return (
        <aside className="w-64 bg-gray-900 border-r border-gray-800 flex flex-col flex-shrink-0">
            {/* Logo */}
            <div className="p-5 border-b border-gray-800">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
                        <Bot size={18} className="text-white" />
                    </div>
                    <div>
                        <h1 className="font-bold text-white text-base leading-tight">TestPlan AI</h1>
                        <p className="text-xs text-gray-500">Agent v1.0</p>
                    </div>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 p-4 space-y-1">
                {links.map(({ to, icon: Icon, label }) => (
                    <NavLink
                        key={to}
                        to={to}
                        end={to === '/'}
                        className={({ isActive }) =>
                            `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${isActive
                                ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                                : 'text-gray-400 hover:bg-gray-800 hover:text-gray-100'
                            }`
                        }
                    >
                        <Icon size={17} />
                        {label}
                    </NavLink>
                ))}
            </nav>

            {/* Footer */}
            <div className="p-4 border-t border-gray-800">
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-800/50">
                    <Zap size={13} className="text-yellow-400" />
                    <span className="text-xs text-gray-400">BLAST Protocol Active</span>
                </div>
            </div>
        </aside>
    );
}
