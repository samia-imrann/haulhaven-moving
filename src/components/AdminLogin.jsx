import { useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export default function AdminLogin({ onSignIn }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) || password.length < 6) {
            setError('Enter a valid email and a password of at least 6 characters.');
            return;
        }

        setIsLoading(true);
        setError('');

        const { data, error: authError } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        setIsLoading(false);

        if (authError) {
            setError(authError.message);
        } else if (data.user) {
            onSignIn(data.user);
        }
    };

    return (
        <div className="flex min-h-[calc(100vh-160px)] items-center justify-center px-4 py-16">
            <div className="w-full max-w-sm">
                <div className="mb-8 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#102A43]">
                        <span className="text-lg font-black text-[#F4B942]">H</span>
                    </div>
                    <h1 className="mt-4 text-xl font-bold text-[#102A43]">Admin sign in</h1>
                    <p className="mt-1 text-sm text-[#526579]">Authorised staff only</p>
                </div>

                <form onSubmit={handleSubmit} noValidate className="rounded-2xl border border-[#E3E8EF] bg-white p-6 shadow-sm">
                    <div className="space-y-4">
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-[#102A43]">Email</label>
                            <input
                                type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                                placeholder="admin@haulhaven.com"
                                className="w-full rounded-xl border border-[#DCE3EB] bg-white px-4 py-3 text-sm text-[#102A43] placeholder:text-[#9AA9B8] outline-none transition focus:border-[#F4B942] focus:ring-2 focus:ring-[#F4B942]/30"
                            />
                        </div>
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-[#102A43]">Password</label>
                            <input
                                type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                className="w-full rounded-xl border border-[#DCE3EB] bg-white px-4 py-3 text-sm text-[#102A43] placeholder:text-[#9AA9B8] outline-none transition focus:border-[#F4B942] focus:ring-2 focus:ring-[#F4B942]/30"
                            />
                        </div>
                    </div>

                    {error && <p className="mt-4 rounded-lg bg-[#FDECEC] px-3 py-2 text-xs font-medium text-[#B42318]">{error}</p>}

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="mt-5 w-full rounded-xl bg-[#F4B942] px-5 py-3.5 text-sm font-bold text-[#102A43] transition hover:bg-[#E9AB2E] disabled:opacity-50"
                    >
                        {isLoading ? 'Signing in…' : 'Sign in'}
                    </button>
                </form>
            </div>
        </div>
    );
}