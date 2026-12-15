import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useLearning } from '../context/LearningContext';

export const ForgotPasswordScreen: React.FC = () => {
  const { navigateTo } = useLearning();

  return (
    <div
      id="screen-forgot-password"
      className="min-h-screen flex flex-col justify-between px-6 py-8 bg-[#FAF8F5] max-w-md mx-auto"
    >
      <div className="pt-4">
        <button
          onClick={() => navigateTo('login')}
          className="flex items-center gap-2 text-xs font-medium text-[#717582] hover:text-[#1E1F24] mb-6 px-3 py-1.5 rounded-full bg-white border border-[#EAE6DF] w-fit"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Login</span>
        </button>

        <h1 className="text-2xl font-bold font-display text-[#1E1F24] tracking-tight">
          Password Reset
        </h1>
        <div className="mt-4 p-4 rounded-2xl bg-white border border-[#EAE6DF]">
          <p role="status" className="text-sm font-semibold text-[#1E1F24]">Password reset is unavailable</p>
          <p className="text-xs text-[#717582] mt-1.5 leading-relaxed">
            This application does not currently have password-reset email delivery configured. No reset link has been sent.
          </p>
        </div>
      </div>

      <div className="text-center pb-4">
        <p className="text-xs text-[#8A8F9E]">
          Remember your password?{' '}
          <button onClick={() => navigateTo('login')} className="text-[#7C6EE6] font-semibold hover:underline">
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
};
