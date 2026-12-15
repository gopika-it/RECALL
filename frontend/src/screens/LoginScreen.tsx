import React, { useState } from 'react';
import { Sparkles, ArrowRight, Mail, Lock } from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { authApi } from '../services/authApi';
import { setToken } from '../services/api';

export const LoginScreen: React.FC = () => {
  const { navigateTo } = useLearning();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const result = await authApi.login({ email, password });
      setToken(result.token);
      navigateTo('home');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      id="screen-login"
      className="min-h-screen flex flex-col justify-between px-6 py-8 bg-[#FAF8F5] max-w-md mx-auto"
    >
      <div className="pt-6">
        {/* Brand Header */}
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-2xl bg-white shadow-sm border border-[#EAE6DF] flex items-center justify-center text-[#7C6EE6]">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xl font-bold font-display tracking-tight text-[#1E1F24]">
              RECALL
            </span>
            <span className="block text-[10px] uppercase font-semibold text-[#8A8F9E] tracking-widest">
              Memory System
            </span>
          </div>
        </div>

        <div className="mb-6">
          <h1 className="text-2xl font-bold font-display text-[#1E1F24] tracking-tight">
            Welcome back
          </h1>
          <p className="text-sm text-[#717582] mt-1">
            Sign in to reconnect with your knowledge.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          {/* Email Field */}
          <div>
            <label className="block text-xs font-medium text-[#4A4E69] mb-1.5 ml-1">
              Email Address
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#8A8F9E]">
                <Mail className="w-4 h-4" />
              </div>
              <input
                id="login-email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full pl-10 pr-4 py-3 bg-white rounded-2xl border border-[#EAE6DF] text-sm text-[#1E1F24] placeholder-[#A0A4B0] focus:outline-none focus:ring-2 focus:ring-[#7C6EE6]/30 focus:border-[#7C6EE6] transition-all shadow-sm"
                placeholder="name@university.edu"
              />
            </div>
          </div>

          {/* Password Field */}
          <div>
            <div className="flex items-center justify-between mb-1.5 ml-1">
              <label className="text-xs font-medium text-[#4A4E69]">Password</label>
              <button
                type="button"
                onClick={() => navigateTo('forgot-password')}
                className="text-xs text-[#7C6EE6] hover:underline font-medium"
              >
                Forgot Password?
              </button>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#8A8F9E]">
                <Lock className="w-4 h-4" />
              </div>
              <input
                id="login-password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full pl-10 pr-4 py-3 bg-white rounded-2xl border border-[#EAE6DF] text-sm text-[#1E1F24] placeholder-[#A0A4B0] focus:outline-none focus:ring-2 focus:ring-[#7C6EE6]/30 focus:border-[#7C6EE6] transition-all shadow-sm"
                placeholder="Enter your password"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs text-[#DC2626] px-1">
              {error}
            </p>
          )}

          <button
            id="login-submit-btn"
            type="submit"
            disabled={submitting}
            className="w-full mt-2 py-3.5 px-6 rounded-2xl bg-[#7C6EE6] hover:bg-[#6C5CE7] active:scale-[0.99] text-white font-medium text-sm shadow-[0_4px_16px_rgba(124,110,230,0.25)] flex items-center justify-center gap-2 transition-all"
          >
            <span>{submitting ? 'Signing in…' : 'Log In'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

      </div>

      {/* Footer Create Account */}
      <div className="pt-6 pb-2 text-center">
        <p className="text-xs text-[#717582]">
          New to RECALL?{' '}
          <button
            onClick={() => navigateTo('signup')}
            className="text-[#7C6EE6] font-semibold hover:underline ml-1"
          >
            Create Account
          </button>
        </p>
      </div>
    </div>
  );
};
