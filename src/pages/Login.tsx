import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Lock, ArrowRight, Loader2, Phone, KeyRound, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { ThemeToggle } from '../components/ThemeToggle';

export default function Login() {
    const [mode, setMode] = useState<'login' | 'forgot-password'>('login');

    // Login State
    const [userCode, setUserCode] = useState('');
    const [password, setPassword] = useState('');

    // Forgot Password State
    const [resetCode, setResetCode] = useState('');
    const [resetMobile, setResetMobile] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [resetSuccess, setResetSuccess] = useState('');

    // Common State
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const { login } = useAuth();
    const navigate = useNavigate();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');
        try {
            await login(userCode, password);
            navigate('/');
        } catch (err: any) {
            setError(err.message || 'Login failed');
        } finally {
            setIsLoading(false);
        }
    };

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');
        setResetSuccess('');

        if (newPassword !== confirmPassword) {
            setError('Passwords do not match');
            setIsLoading(false);
            return;
        }

        try {
            const response = await fetch('/api/reset-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userCode: resetCode, mobile: resetMobile, newPassword }),
            });

            if (!response.ok) {
                let errorMessage = 'Failed to reset password';
                try {
                    const data = await response.json();
                    if (data.message) errorMessage = data.message;
                } catch (e) {
                    errorMessage = `Server error (${response.status}): Backend might be offline.`;
                }
                throw new Error(errorMessage);
            }

            await response.json();

            setResetSuccess('Password reset successful! You can now login.');
            setTimeout(() => {
                setMode('login');
                setResetSuccess('');
                setResetCode('');
                setResetMobile('');
                setNewPassword('');
                setConfirmPassword('');
            }, 2000);
        } catch (err: any) {
            setError(err.message || 'Reset failed');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen w-full flex overflow-hidden font-sans">
            {/* ─── LEFT PANEL: Login Form ─── */}
            <div className="relative flex flex-col w-full lg:w-1/2 min-h-screen bg-slate-50 dark:bg-[#0B1110] transition-colors duration-500">

                {/* Theme Toggle - Positioned cleanly in top right of mobile, or top left of card */}
                <div className="absolute top-6 right-6 z-50">
                    <ThemeToggle />
                </div>

                <div className="flex-1 flex flex-col justify-center px-6 sm:px-12 lg:px-20 xl:px-24">
                    <div className="w-full max-w-[420px] mx-auto">

                        {/* Header / Brand */}
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5 }}
                            className="mb-8"
                        >
                            {/* <div className="flex items-center gap-3 mb-8">
                                <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-emerald-600 text-white font-bold text-lg shadow-sm">
                                    G
                                </div>
                                <span className="text-base font-bold text-slate-800 dark:text-slate-100 tracking-tight">
                                    Gyandhara CRM
                                </span>
                            </div> */}

                            <AnimatePresence mode="wait">
                                {mode === 'login' ? (
                                    <motion.div key="heading-login" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                                            Welcome To CRM
                                        </h1>
                                        <p className="text-emerald-600 dark:text-emerald-400 mt-2 text-[15px] font-medium tracking-wide">
                                            {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                                        </p>
                                    </motion.div>
                                ) : (
                                    <motion.div key="heading-reset" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                                            Reset Password
                                        </h1>
                                        <p className="text-emerald-600 dark:text-emerald-400 mt-2 text-[15px] font-medium tracking-wide">
                                            {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                                        </p>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>

                        {/* Form Card */}
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.1 }}
                            className="bg-white dark:bg-[#131E1C] rounded-2xl shadow-[0px_4px_40px_rgba(0,0,0,0.04)] dark:shadow-[0px_4px_40px_rgba(0,0,0,0.3)] border border-slate-100 dark:border-slate-800/60 px-6 sm:px-10 py-10 sm:py-14"
                        >
                            <AnimatePresence mode="wait">
                                {mode === 'login' ? (
                                    <motion.form
                                        key="form-login"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        onSubmit={handleLogin}
                                        className="space-y-8"
                                    >
                                        {/* Error State */}
                                        {error && (
                                            <div className="flex items-center gap-3 p-3.5 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm rounded-xl border border-red-100 dark:border-red-900/30">
                                                <span className="shrink-0 text-red-500 text-lg leading-none">⚠️</span>
                                                <p className="font-medium">{error}</p>
                                            </div>
                                        )}

                                        <div className="space-y-4">
                                            <div className="space-y-1.5">
                                                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">User Code</label>
                                                <div className="relative group">
                                                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-slate-400 transition-colors group-focus-within:text-emerald-500" strokeWidth={1.5} />
                                                    <input
                                                        type="text"
                                                        value={userCode}
                                                        onChange={(e) => setUserCode(e.target.value)}
                                                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-[#0B1110] border border-slate-200 dark:border-slate-800 rounded-xl text-sm transition-all focus:bg-white dark:focus:bg-transparent focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 dark:text-slate-100 outline-none placeholder:text-slate-400"
                                                        placeholder="Enter your CRM ID"
                                                        required
                                                    />
                                                </div>
                                            </div>

                                            <div className="space-y-1.5">
                                                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Password</label>
                                                <div className="relative group">
                                                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-slate-400 transition-colors group-focus-within:text-emerald-500" strokeWidth={1.5} />
                                                    <input
                                                        type="password"
                                                        value={password}
                                                        onChange={(e) => setPassword(e.target.value)}
                                                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-[#0B1110] border border-slate-200 dark:border-slate-800 rounded-xl text-sm transition-all focus:bg-white dark:focus:bg-transparent focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 dark:text-slate-100 outline-none placeholder:text-slate-400"
                                                        placeholder="••••••••"
                                                        required
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between">
                                            <label className="flex items-center gap-2 cursor-pointer group">
                                                <input
                                                    type="checkbox"
                                                    className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500/30 transition-shadow bg-white"
                                                />
                                                <span className="text-sm text-slate-600 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-200 transition-colors">Remember me</span>
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() => { setError(''); setMode('forgot-password'); }}
                                                className="text-sm font-medium text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
                                            >
                                                Forgot password?
                                            </button>
                                        </div>

                                        <button
                                            type="submit"
                                            disabled={isLoading}
                                            className={cn(
                                                'w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm shadow-[0_4px_14px_0_rgba(16,185,129,0.25)] transition-all active:scale-[0.98] flex items-center justify-center gap-2',
                                                isLoading && 'opacity-80 cursor-not-allowed shadow-none'
                                            )}
                                        >
                                            {isLoading ? (
                                                <Loader2 className="h-5 w-5 animate-spin" />
                                            ) : (
                                                <>
                                                    Sign In
                                                    <ArrowRight className="h-4 w-4" />
                                                </>
                                            )}
                                        </button>
                                    </motion.form>
                                ) : (
                                    <motion.form
                                        key="form-reset"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        onSubmit={handleResetPassword}
                                        className="space-y-7"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => { setError(''); setMode('login'); }}
                                            className="flex items-center text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors -ml-1 pb-1"
                                        >
                                            <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to Login
                                        </button>

                                        {error && (
                                            <div className="flex items-center gap-3 p-3.5 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm rounded-xl border border-red-100 dark:border-red-900/30">
                                                <span className="shrink-0 text-red-500">⚠️</span>
                                                <p className="font-medium">{error}</p>
                                            </div>
                                        )}
                                        {resetSuccess && (
                                            <div className="flex items-center gap-3 p-3.5 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 text-sm rounded-xl border border-emerald-200 dark:border-emerald-800/40">
                                                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                                                <p className="font-medium">{resetSuccess}</p>
                                            </div>
                                        )}

                                        <div className="space-y-4">
                                            {[
                                                { label: 'User Code', icon: User, value: resetCode, onChange: setResetCode, placeholder: 'e.g. 600271', type: 'text' },
                                                { label: 'Mobile Number', icon: Phone, value: resetMobile, onChange: setResetMobile, placeholder: 'Registered mobile no.', type: 'tel' },
                                                { label: 'New Password', icon: KeyRound, value: newPassword, onChange: setNewPassword, placeholder: 'Create new password', type: 'password' },
                                                { label: 'Confirm Password', icon: KeyRound, value: confirmPassword, onChange: setConfirmPassword, placeholder: 'Confirm new password', type: 'password' },
                                            ].map(({ label, icon: Icon, value, onChange, placeholder, type }) => (
                                                <div key={label} className="space-y-1.5">
                                                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</label>
                                                    <div className="relative group">
                                                        <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-slate-400 transition-colors group-focus-within:text-emerald-500" strokeWidth={1.5} />
                                                        <input
                                                            type={type}
                                                            value={value}
                                                            onChange={(e) => onChange(e.target.value)}
                                                            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-[#0B1110] border border-slate-200 dark:border-slate-800 rounded-xl text-sm transition-all focus:bg-white dark:focus:bg-transparent focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 dark:text-slate-100 outline-none placeholder:text-slate-400"
                                                            placeholder={placeholder}
                                                            required
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        <button
                                            type="submit"
                                            disabled={isLoading}
                                            className={cn(
                                                'w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm shadow-[0_4px_14px_0_rgba(16,185,129,0.25)] transition-all active:scale-[0.98] mt-2 flex justify-center items-center',
                                                isLoading && 'opacity-80 cursor-not-allowed shadow-none'
                                            )}
                                        >
                                            {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Reset Password'}
                                        </button>
                                    </motion.form>
                                )}
                            </AnimatePresence>
                        </motion.div>

                        {/* <div className="mt-8 text-center sm:text-left">
                            <p className="text-sm text-slate-500 dark:text-slate-500 font-medium">
                                © 2024 Gyandhara Industries.<br className="sm:hidden" /> All rights reserved.
                            </p>
                        </div> */}
                    </div>
                </div>
            </div>

            {/* ─── RIGHT PANEL: Hero Image ─── */}
            <div className="hidden lg:flex lg:w-1/2 relative bg-[#F4F7F5] dark:bg-emerald-950 overflow-hidden">
                {/* Background image - Cover to fit container perfectly */}
                <div
                    className="absolute inset-0 bg-cover bg-center bg-no-repeat"
                    style={{ backgroundImage: "url('/login-hero.png')" }}
                />

                {/* Highly subtle gradient overlay at the bottom to ensure the CRM text pops, without darkening the entire image */}
                <div className="absolute inset-x-0 bottom-0 h-[40%] bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />

                {/* Content Overlay */}
                <div className="relative z-10 flex flex-col justify-between w-full h-full p-12">

                    {/* Top Status Badge */}
                    <div className="flex justify-start">
                        <div className="flex items-center gap-2 bg-white/20 dark:bg-black/30 backdrop-blur-md border border-white/20 dark:border-white/10 rounded-full px-4 py-1.5 shadow-sm">
                            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                            <span className="text-slate-900 dark:text-white text-xs font-semibold tracking-wide">Secure Connection</span>
                        </div>
                    </div>

                    {/* Bottom Branding Text */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        className="mb-8"
                    >
                        <h2 className="text-5xl xl:text-6xl font-bold text-white font-display tracking-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] leading-tight">
                            Gyandhara
                            <span className="block text-emerald-400 mt-1">CRM</span>
                        </h2>
                    </motion.div>
                </div>
            </div>
        </div>
    );
}
