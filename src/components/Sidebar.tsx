import { useState } from 'react';
import { LayoutDashboard, Ticket, Settings, Database, Users, BarChart3, LogOut, X, Plus, Calendar as CalendarIcon, MailWarning } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useTabs } from '../context/TabContext';

interface SidebarProps {
    isOpen: boolean;
    onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
    const { logout, user } = useAuth();
    const { updateTabPath, activeTabId, tabs } = useTabs();
    
    // Desktop hover state
    const [isHovered, setIsHovered] = useState(false);

    const menuItems = [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/' },
        { id: 'tickets', label: 'Tickets', icon: Ticket, path: '/tickets' },
        { id: 'calendar', label: 'Calendar', icon: CalendarIcon, path: '/calendar' },
        { id: 'customers', label: 'Customers', icon: Users, path: '/customers' },
        { id: 'reports', label: 'Reports', icon: BarChart3, path: '/reports' },
        { id: 'masters', label: 'Masters', icon: Database, path: '/masters' },
        { id: 'settings', label: 'Settings', icon: Settings, path: '/settings' },
        { id: 'escalation', label: 'Escalation Config', icon: MailWarning, path: '/settings/escalation' },
    ];

    const currentPath = tabs.find(t => t.id === activeTabId)?.path || '/';

    const handleNavigation = (path: string, label: string) => {
        updateTabPath(activeTabId, path, label);
        if (window.innerWidth < 768) onClose();
    };

    // Shared content renderer. It uses `isCollapsed` to conditionally render text.
    const renderContent = (isCollapsed: boolean) => (
        <div className="h-full flex flex-col bg-white dark:bg-slate-900 border-r border-slate-200/60 dark:border-slate-800/60 overflow-hidden">
            {/* 1. Branding */}
            <div className={`flex items-center gap-3 py-6 border-b border-slate-50 dark:border-slate-800/50 transition-all duration-300 ${isCollapsed ? 'px-3 justify-center' : 'px-6'}`}>
                <div className="w-8 h-8 rounded-lg min-w-8 bg-indigo-600 flex items-center justify-center text-white font-bold text-lg shadow-indigo-200 dark:shadow-none shrink-0">
                    C
                </div>
                {!isCollapsed && (
                    <motion.div 
                        initial={{ opacity: 0, width: 0 }}
                        animate={{ opacity: 1, width: 'auto' }}
                        exit={{ opacity: 0, width: 0 }}
                        className="overflow-hidden whitespace-nowrap"
                    >
                        <div className="font-bold text-xl text-slate-800 dark:text-slate-100 tracking-tight font-display leading-none">Gyandhara</div>
                        {user && <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">Hi, {user.name.split(' ')[0]}</div>}
                    </motion.div>
                )}
                {!isCollapsed && (
                    <button onClick={onClose} className="md:hidden ml-auto p-2 text-slate-400 hover:bg-slate-100 rounded-lg">
                        <X size={20} />
                    </button>
                )}
            </div>

            {/* 2. Add Ticket Action */}
            <div className={`mt-4 mb-2 transition-all duration-300 ${isCollapsed ? 'px-2' : 'px-4'}`}>
                <button
                    onClick={() => handleNavigation('/tickets/new', 'New Ticket')}
                    className={`w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-lg shadow-indigo-500/20 active:scale-[0.98] transition-all font-medium group ${isCollapsed ? 'py-3' : 'py-2.5 px-4 text-sm'}`}
                    title={isCollapsed ? "New Ticket" : undefined}
                >
                    <Plus className="w-4 h-4 shrink-0 group-hover:rotate-90 transition-transform" />
                    {!isCollapsed && <span className="whitespace-nowrap">New Ticket</span>}
                </button>
            </div>

            {/* 3. Navigation Links */}
            <nav className="flex-1 space-y-1 overflow-y-auto overflow-x-hidden py-4 scrollbar-hide">
                <div className={`transition-all duration-300 ${isCollapsed ? 'px-2' : 'px-4'}`}>
                    {menuItems.map((item) => {
                        const isActive = currentPath === item.path;
                        return (
                            <button
                                key={item.path}
                                onClick={() => handleNavigation(item.path, item.label)}
                                title={isCollapsed ? item.label : undefined}
                                className={`w-full flex items-center gap-3 py-3 rounded-xl transition-all duration-200 group relative ${isCollapsed ? 'px-0 justify-center' : 'px-4'} ${isActive
                                    ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 shadow-sm'
                                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 hover:bg-slate-50'
                                }`}
                            >
                                {isActive && !isCollapsed && (
                                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-indigo-600 rounded-r-full" />
                                )}
                                <item.icon className={`w-5 h-5 shrink-0 transition-colors ${isActive ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
                                {!isCollapsed && (
                                    <span className="text-sm font-medium whitespace-nowrap">{item.label}</span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </nav>

            {/* 4. Logout */}
            <div className={`border-t border-slate-100 dark:border-slate-800 mt-auto transition-all duration-300 ${isCollapsed ? 'p-2' : 'p-4'}`}>
                <button
                    onClick={logout}
                    title={isCollapsed ? "Sign Out" : undefined}
                    className={`w-full flex items-center gap-3 py-2.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all text-sm font-medium group ${isCollapsed ? 'justify-center px-0' : 'px-3'}`}
                >
                    <LogOut className="w-4 h-4 shrink-0 group-hover:-translate-x-1 transition-transform" />
                    {!isCollapsed && <span className="whitespace-nowrap">Sign Out</span>}
                </button>
            </div>
        </div>
    );

    return (
        <>
            {/* Desktop Sidebar (Collapsible) */}
            <aside 
                className={`hidden md:flex fixed left-0 top-0 h-screen z-50 flex-col transition-all duration-300 ease-in-out border-r border-slate-200/60 shadow-sm bg-white`}
                style={{ width: isHovered ? '260px' : '80px' }}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
            >
                {renderContent(!isHovered)}
            </aside>

            {/* Mobile Sidebar (Drawer) */}
            <AnimatePresence>
                {isOpen && (
                    <>
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={onClose}
                            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 md:hidden"
                        />
                        <motion.aside
                            initial={{ x: "-100%" }}
                            animate={{ x: 0 }}
                            exit={{ x: "-100%" }}
                            transition={{ type: "spring", stiffness: 300, damping: 30 }}
                            className="fixed left-0 top-0 h-full w-72 bg-white/90 backdrop-blur-xl border-r border-white/20 z-50 md:hidden shadow-2xl"
                        >
                            {renderContent(false)}
                        </motion.aside>
                    </>
                )}
            </AnimatePresence>
        </>
    );
}
