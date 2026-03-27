import React, { useState, useEffect } from 'react';
import { Save, RefreshCw, Mail, Clock, Send, Eye, ShieldCheck, Server, AlertCircle } from 'lucide-react';
import { cn } from '../lib/utils';

type TabType = 'matrix' | 'smtp' | 'preview' | 'logs';

export default function EscalationSettings() {
    const [activeTab, setActiveTab] = useState<TabType>('matrix');
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState('');

    // --- SMTP State ---
    const [smtp, setSmtp] = useState({ host: '', port: '587', user: '', pass: '', fromEmail: '', scheduleTime: '10:00' });

    // --- Matrix State ---
    const [levels, setLevels] = useState<any[]>([]);
    const [selectedLevelId, setSelectedLevelId] = useState<string>('L1');
    const [matrixForm, setMatrixForm] = useState({
        levelName: 'L1', levelLabel: 'Level 1', email: '', ccEmail: '',
        subjectTemplate: '', bodyTemplate: '', escalationHours: 24, isActive: true
    });

    // --- Preview/Manual State ---
    const [previewHtml, setPreviewHtml] = useState('');
    const [previewLevel, setPreviewLevel] = useState('L1');

    // --- Logs State ---
    const [logs, setLogs] = useState<any[]>([]);

    useEffect(() => {
        if (activeTab === 'smtp') fetchSmtp();
        else if (activeTab === 'matrix') fetchMatrix();
        else if (activeTab === 'logs') fetchLogs();
    }, [activeTab]);

    useEffect(() => {
        if (activeTab === 'matrix') {
            const found = levels.find(l => l.Level_Name === selectedLevelId);
            if (found) {
                setMatrixForm({
                    levelName: found.Level_Name, levelLabel: found.Level_Label || '', email: found.Email || '',
                    ccEmail: found.CC_Email || '', subjectTemplate: found.Subject_Template || '',
                    bodyTemplate: found.Body_Template || '', escalationHours: found.Escalation_Hours || 24,
                    isActive: found.Is_Active
                });
            } else {
                setMatrixForm({
                    levelName: selectedLevelId, levelLabel: `Level ${selectedLevelId.replace('L', '')}`, email: '',
                    ccEmail: '', subjectTemplate: 'Pending Tickets Summary - {{LevelName}}', bodyTemplate: '<h2>Pending Tickets</h2>{{TicketTable}}',
                    escalationHours: 24 * parseInt(selectedLevelId.replace('L', '') || '1'), isActive: true
                });
            }
        }
    }, [selectedLevelId, levels]);

    const showMsg = (msg: string) => { setMessage(msg); setTimeout(() => setMessage(''), 3000); };

    // --- Actions ---
    const fetchSmtp = async () => {
        try {
            const res = await fetch('/api/settings/smtp');
            const data = await res.json();
            if (data.SMTP_Host) {
                setSmtp({
                    host: data.SMTP_Host, port: data.SMTP_Port?.toString() || '587',
                    user: data.SMTP_User, pass: data.SMTP_Pass, fromEmail: data.From_Email,
                    scheduleTime: data.Daily_Schedule_Time?.substring(0, 5) || '10:00'
                });
            }
        } catch (e) {}
    };

    const saveSmtp = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const res = await fetch('/api/settings/smtp', {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(smtp)
            });
            const data = await res.json();
            showMsg(data.message || 'Saved successfully');
        } finally { setIsLoading(false); }
    };

    const fetchMatrix = async () => {
        try {
            const res = await fetch('/api/settings/escalation');
            const data = await res.json();
            setLevels(data || []);
        } catch (e) {}
    };

    const saveMatrixLevel = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const res = await fetch(`/api/settings/escalation/${matrixForm.levelName}`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(matrixForm)
            });
            const data = await res.json();
            showMsg(data.message || 'Saved successfully');
            fetchMatrix(); // refresh
        } finally { setIsLoading(false); }
    };

    const fetchLogs = async () => {
        try {
            const res = await fetch('/api/settings/mail-logs');
            const data = await res.json();
            setLogs(data || []);
        } catch (e) {}
    };

    const handlePreview = async () => {
        setIsLoading(true);
        setPreviewHtml('');
        try {
            const res = await fetch(`/api/settings/escalation-preview/${previewLevel}`, { method: 'POST' });
            const data = await res.json();
            setPreviewHtml(data.html || data.message || 'Error parsing preview');
        } finally { setIsLoading(false); }
    };

    const handleBroadcast = async () => {
        if (!confirm(`Are you sure you want to broadcast the ${previewLevel} summary NOW?`)) return;
        setIsLoading(true);
        try {
            const res = await fetch(`/api/settings/escalation-send/${previewLevel}`, { method: 'POST' });
            const data = await res.json();
            showMsg(data.message);
        } finally { setIsLoading(false); }
    };

    // --- Renders ---
    return (
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto min-h-screen bg-slate-50 dark:bg-slate-900">
            
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
                    <Mail className="h-6 w-6 text-indigo-600" />
                    Escalation Mailer Configuration
                </h1>
                <p className="mt-2 text-slate-500 text-sm">Configure automated daily summaries, email templates, and SMTP credentials for your ticketing timeline.</p>
            </div>

            {/* Notification Toast */}
            {message && (
                <div className="fixed top-4 right-4 z-50 bg-slate-800 text-white px-4 py-3 rounded-lg shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    <span className="text-sm font-medium">{message}</span>
                </div>
            )}

            {/* Tabs */}
            <div className="flex border-b border-slate-200 dark:border-slate-800 mb-8 overflow-x-auto">
                {[
                    { id: 'matrix', label: 'Levels & Templates', icon: Server },
                    { id: 'smtp', label: 'SMTP & Schedule', icon: Clock },
                    { id: 'preview', label: 'Preview & Send', icon: Send },
                    { id: 'logs', label: 'Delivery Logs', icon: RefreshCw }
                ].map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id as TabType)}
                        className={cn(
                            "flex items-center gap-2 px-6 py-3 border-b-2 text-sm font-medium transition-colors whitespace-nowrap",
                            activeTab === tab.id 
                                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400" 
                                : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                        )}
                    >
                        <tab.icon className="h-4 w-4" />
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Content areas */}
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700/60 overflow-hidden">
                
                {/* 1. MATRIX & TEMPLATES */}
                {activeTab === 'matrix' && (
                    <div className="flex flex-col md:flex-row">
                        <div className="w-full md:w-64 border-r border-slate-200 dark:border-slate-700/60 p-4">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 uppercase tracking-wider text-slate-400 font-display">Select Level</h3>
                            <div className="space-y-1.5">
                                {['L1', 'L2', 'L3', 'L4', 'L5'].map(lvl => (
                                    <button
                                        key={lvl}
                                        onClick={() => setSelectedLevelId(lvl)}
                                        className={cn(
                                            "w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center justify-between",
                                            selectedLevelId === lvl 
                                                ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400" 
                                                : "text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/50"
                                        )}
                                    >
                                        <span>Level {lvl.replace('L', '')}</span>
                                        {levels.some(l => l.Level_Name === lvl && l.Is_Active) && (
                                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <form onSubmit={saveMatrixLevel} className="flex-1 p-6 space-y-6">
                            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-4">
                                <h2 className="text-lg font-bold text-slate-800 dark:text-white">Configure {selectedLevelId}</h2>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input type="checkbox" checked={matrixForm.isActive} onChange={e => setMatrixForm({...matrixForm, isActive: e.target.checked})} className="rounded text-indigo-600 focus:ring-indigo-500 border-slate-300" />
                                    <span className="text-sm font-medium text-slate-600 dark:text-slate-300">Level Active</span>
                                </label>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">To Email (Comma separated)</label>
                                    <input type="text" value={matrixForm.email} onChange={e => setMatrixForm({...matrixForm, email: e.target.value})} className="w-full rounded-lg border-slate-300 dark:border-slate-600 dark:bg-slate-900 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" placeholder="rsm@company.com" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">CC Email</label>
                                    <input type="text" value={matrixForm.ccEmail} onChange={e => setMatrixForm({...matrixForm, ccEmail: e.target.value})} className="w-full rounded-lg border-slate-300 dark:border-slate-600 dark:bg-slate-900 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" placeholder="admin@company.com" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Threshold Hours</label>
                                    <input type="number" value={matrixForm.escalationHours} onChange={e => setMatrixForm({...matrixForm, escalationHours: parseFloat(e.target.value)})} className="w-full rounded-lg border-slate-300 dark:border-slate-600 dark:bg-slate-900 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" placeholder="24" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Level Label</label>
                                    <input type="text" value={matrixForm.levelLabel} onChange={e => setMatrixForm({...matrixForm, levelLabel: e.target.value})} className="w-full rounded-lg border-slate-300 dark:border-slate-600 dark:bg-slate-900 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" placeholder="RSM Escalation" />
                                </div>
                            </div>

                            <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-700">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Subject Template <span className="text-slate-400 font-normal">Variables: {'{{LevelName}}'}, {'{{TicketCount}}'}, {'{{Date}}'}</span></label>
                                    <input type="text" value={matrixForm.subjectTemplate} onChange={e => setMatrixForm({...matrixForm, subjectTemplate: e.target.value})} className="w-full rounded-lg border-slate-300 dark:border-slate-600 dark:bg-slate-900 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1 flex justify-between">
                                        <span>HTML Body Template</span>
                                        <span className="text-slate-400 font-normal text-xs">Required Variable: {'{{TicketTable}}'}</span>
                                    </label>
                                    <textarea rows={10} value={matrixForm.bodyTemplate} onChange={e => setMatrixForm({...matrixForm, bodyTemplate: e.target.value})} className="w-full rounded-lg border-slate-300 dark:border-slate-600 dark:bg-slate-900 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 font-mono text-xs" />
                                </div>
                            </div>

                            <div className="flex justify-end pt-4">
                                <button type="submit" disabled={isLoading} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors">
                                    {isLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                                    Save Level Configuration
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {/* 2. SMTP SETTINGS */}
                {activeTab === 'smtp' && (
                    <form onSubmit={saveSmtp} className="p-6 md:p-8 space-y-8 max-w-3xl">
                        <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-lg p-4 flex gap-3">
                            <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                            <div className="text-sm text-amber-800 dark:text-amber-200/80">
                                <p className="font-semibold mb-1">Global Configuration</p>
                                <p>These SMTP settings are used exclusively for sending automated Daily Ticket Summaries. The password is stored in your database.</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">SMTP Host</label>
                            <input required type="text" value={smtp.host} onChange={e => setSmtp({...smtp, host: e.target.value})} className="w-full rounded-lg border-slate-300 dark:border-slate-700 dark:bg-slate-900 px-3 py-2 text-sm" placeholder="smtp.gmail.com" /></div>
                            
                            <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">SMTP Port</label>
                            <input required type="number" value={smtp.port} onChange={e => setSmtp({...smtp, port: e.target.value})} className="w-full rounded-lg border-slate-300 dark:border-slate-700 dark:bg-slate-900 px-3 py-2 text-sm" placeholder="587" /></div>
                            
                            <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">SMTP Username</label>
                            <input required type="text" value={smtp.user} onChange={e => setSmtp({...smtp, user: e.target.value})} className="w-full rounded-lg border-slate-300 dark:border-slate-700 dark:bg-slate-900 px-3 py-2 text-sm" placeholder="email@company.com" /></div>
                            
                            <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">SMTP Password</label>
                            <input type="password" value={smtp.pass} onChange={e => setSmtp({...smtp, pass: e.target.value})} className="w-full rounded-lg border-slate-300 dark:border-slate-700 dark:bg-slate-900 px-3 py-2 text-sm" placeholder="••••••••" /></div>
                            
                            <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Sender Email ("From" Field)</label>
                            <input required type="email" value={smtp.fromEmail} onChange={e => setSmtp({...smtp, fromEmail: e.target.value})} className="w-full rounded-lg border-slate-300 dark:border-slate-700 dark:bg-slate-900 px-3 py-2 text-sm" placeholder="crm-alerts@company.com" /></div>
                            
                            <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Daily Send Time</label>
                            <input required type="time" value={smtp.scheduleTime} onChange={e => setSmtp({...smtp, scheduleTime: e.target.value})} className="w-full rounded-lg border-slate-300 dark:border-slate-700 dark:bg-slate-900 px-3 py-2 text-sm" /></div>
                        </div>

                        <div className="flex justify-start pt-4 border-t border-slate-100 dark:border-slate-700">
                            <button type="submit" disabled={isLoading} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-lg text-sm font-semibold transition-colors">
                                {isLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                                Save Global Settings
                            </button>
                        </div>
                    </form>
                )}

                {/* 3. PREVIEW & MANUAL BROADCAST */}
                {activeTab === 'preview' && (
                    <div className="flex flex-col md:flex-row h-[700px]">
                        <div className="w-full md:w-64 border-r border-slate-200 dark:border-slate-700 p-6 bg-slate-50 dark:bg-slate-800/50">
                            <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-4">Manual Operations</h3>
                            
                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Target Level</label>
                            <select value={previewLevel} onChange={e => setPreviewLevel(e.target.value)} className="w-full rounded-lg border-slate-300 dark:border-slate-600 dark:bg-slate-900 text-sm py-2 mb-6">
                                {['L1', 'L2', 'L3', 'L4', 'L5'].map(l => <option key={l} value={l}>{l} Summary</option>)}
                            </select>

                            <button onClick={handlePreview} disabled={isLoading} className="w-full flex items-center justify-center gap-2 bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white px-4 py-2.5 rounded-lg text-sm font-semibold mb-4 transition-colors">
                                <Eye className="h-4 w-4" /> Live HTML Preview
                            </button>

                            <button onClick={handleBroadcast} disabled={isLoading} className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors border border-transparent">
                                <Send className="h-4 w-4" /> Send Email NOW
                            </button>
                            <p className="text-xs text-slate-500 mt-3 text-center">Overrides timeline, sends to To/CC list immediately.</p>
                        </div>

                        <div className="flex-1 bg-white dark:bg-slate-900 p-0 relative">
                            {isLoading && <div className="absolute inset-0 bg-white/50 dark:bg-slate-900/50 flex items-center justify-center"><RefreshCw className="h-8 w-8 text-indigo-600 animate-spin" /></div>}
                            {previewHtml ? (
                                <iframe srcDoc={previewHtml} className="w-full h-full border-0" title="Email Preview" />
                            ) : (
                                <div className="h-full flex flex-col items-center justify-center text-slate-400">
                                    <Mail className="h-12 w-12 mb-3 opacity-20" />
                                    <p>Click "Live HTML Preview" to render the template.</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* 4. DELIVERY LOGS */}
                {activeTab === 'logs' && (
                    <div className="p-0 overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-slate-500 uppercase bg-slate-50 dark:bg-slate-800/80">
                                <tr>
                                    <th className="px-6 py-4">Timestamp</th>
                                    <th className="px-6 py-4">Level</th>
                                    <th className="px-6 py-4">Sent To</th>
                                    <th className="px-6 py-4 text-center">Tickets Included</th>
                                    <th className="px-6 py-4 text-center">Status</th>
                                    <th className="px-6 py-4">Error (if any)</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {logs.map(log => (
                                    <tr key={log.Log_ID} className="bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                        <td className="px-6 py-3 whitespace-nowrap text-slate-600 dark:text-slate-400">
                                            {new Date(log.Sent_At).toLocaleString()}
                                        </td>
                                        <td className="px-6 py-3 font-medium text-slate-900 dark:text-white">
                                            {log.Level_Name}
                                        </td>
                                        <td className="px-6 py-3 text-slate-500 max-w-xs truncate" title={`To: ${log.To_Email}\nCC: ${log.CC_Email}`}>
                                            {log.To_Email}
                                        </td>
                                        <td className="px-6 py-3 text-center font-semibold text-slate-700 dark:text-slate-300">
                                            {log.Total_Tickets_Included}
                                        </td>
                                        <td className="px-6 py-3 text-center">
                                            <span className={cn("px-2.5 py-1 rounded-full text-xs font-semibold", log.Status === 'Sent' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400' : 'bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400')}>
                                                {log.Status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-3 text-red-500 text-xs truncate max-w-[200px]" title={log.Error_Message}>
                                            {log.Error_Message || '-'}
                                        </td>
                                    </tr>
                                ))}
                                {logs.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-8 text-center text-slate-500">No delivery logs found.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
