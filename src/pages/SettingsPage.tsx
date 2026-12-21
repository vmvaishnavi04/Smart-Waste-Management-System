import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Sun,
  Moon,
  LogOut,
  Cpu,
  Loader2,
  Bell,
} from 'lucide-react';
import type { MLPipelineInfo, UserProfile } from '../types';
import { api } from '../services/api';

interface SettingsPageProps {
  user: UserProfile;
  theme: 'light' | 'dark';
  onThemeChange: (next: 'light' | 'dark') => void;
  onUserUpdated: (next: UserProfile) => void;
  onLogout: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  user,
  theme,
  onThemeChange,
  onUserUpdated,
  onLogout,
}) => {
  const [fullName, setFullName] = useState(user.full_name);
  const [email, setEmail] = useState(user.email);
  const [username, setUsername] = useState(user.username);
  const [notificationsEnabled, setNotificationsEnabled] = useState(user.notifications_enabled);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const [pipelineInfo, setPipelineInfo] = useState<MLPipelineInfo | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  useEffect(() => {
    api
      .getMLPipelineInfo()
      .then((info) => setPipelineInfo(info))
      .catch(() => {});
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSavingProfile(true);
    try {
      const res = await api.updateProfile({
        full_name: fullName,
        email,
        username,
      });
      onUserUpdated(res.user);
      setFeedback({ type: 'success', message: res.message });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to update profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (newPassword.length < 8) {
      setFeedback({ type: 'error', message: 'New password must be at least 8 characters long.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setFeedback({ type: 'error', message: 'New password and confirmation do not match.' });
      return;
    }
    setSavingPassword(true);
    try {
      const res = await api.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setFeedback({ type: 'success', message: res.message });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Could not change password.',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleToggleTheme = async (next: 'light' | 'dark') => {
    onThemeChange(next);
    try {
      const res = await api.updatePreferences({ theme_preference: next });
      onUserUpdated(res.user);
    } catch {
      // keep local UI preference even if transient error
    }
  };

  const handleToggleNotifications = async (enabled: boolean) => {
    setNotificationsEnabled(enabled);
    try {
      const res = await api.updatePreferences({ notifications_enabled: enabled });
      onUserUpdated(res.user);
      setFeedback({ type: 'success', message: 'Notification preference updated.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to save preference.',
      });
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#0F2419] dark:text-white">
          Settings &amp; ML Pipeline Architecture
        </h2>
        <p className="text-sm text-[#4C6658] dark:text-[#9AB3A4] mt-1">
          Manage your profile, password, appearance, detection notifications, and review the
          machine learning model pipeline configuration.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className={`p-4 rounded-xl border text-sm flex items-center gap-2.5 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-800 dark:text-red-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Update Profile */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-6 space-y-4"
        >
          <h3 className="font-display text-lg font-semibold text-[#0F2419] dark:text-white">
            Update Profile
          </h3>
          <div>
            <label className="block text-xs font-medium text-[#4C6658] dark:text-[#96B3A2] mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-[#CEDCD3] dark:border-[#244032] bg-white dark:bg-[#0C1913] text-sm text-[#0F2419] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4C6658] dark:text-[#96B3A2] mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-[#CEDCD3] dark:border-[#244032] bg-white dark:bg-[#0C1913] text-sm text-[#0F2419] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4C6658] dark:text-[#96B3A2] mb-1">
              Username
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-[#CEDCD3] dark:border-[#244032] bg-white dark:bg-[#0C1913] text-sm text-[#0F2419] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="px-4 py-2.5 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-medium transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            {savingProfile && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Save Profile</span>
          </button>
        </form>

        {/* Change Password */}
        <form
          onSubmit={handleChangePassword}
          className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-6 space-y-4"
        >
          <h3 className="font-display text-lg font-semibold text-[#0F2419] dark:text-white">
            Change Password
          </h3>
          <div>
            <label className="block text-xs font-medium text-[#4C6658] dark:text-[#96B3A2] mb-1">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-[#CEDCD3] dark:border-[#244032] bg-white dark:bg-[#0C1913] text-sm text-[#0F2419] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4C6658] dark:text-[#96B3A2] mb-1">
              New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full px-3.5 py-2 rounded-lg border border-[#CEDCD3] dark:border-[#244032] bg-white dark:bg-[#0C1913] text-sm text-[#0F2419] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4C6658] dark:text-[#96B3A2] mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-[#CEDCD3] dark:border-[#244032] bg-white dark:bg-[#0C1913] text-sm text-[#0F2419] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
            />
          </div>
          <button
            type="submit"
            disabled={savingPassword}
            className="px-4 py-2.5 rounded-lg bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-medium transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            {savingPassword && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Update Password</span>
          </button>
        </form>
      </div>

      {/* Appearance & Notification Preferences */}
      <section className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-6 space-y-5">
        <h3 className="font-display text-lg font-semibold text-[#0F2419] dark:text-white">
          Interface &amp; Notification Preferences
        </h3>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E6EFE9] dark:border-[#1C3227]">
          <div>
            <p className="text-sm font-medium text-[#0F2419] dark:text-white">Theme Preference</p>
            <p className="text-xs text-[#4C6658] dark:text-[#96B3A2] mt-0.5">
              Switch between crisp daylight green-white mode and low-glare dark mode.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#E9F2EC] dark:bg-[#14291F] self-start">
            <button
              type="button"
              onClick={() => void handleToggleTheme('light')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                theme === 'light'
                  ? 'bg-white text-[#0F2419] shadow-sm'
                  : 'text-[#466253] dark:text-[#96B3A2]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Light Mode</span>
            </button>
            <button
              type="button"
              onClick={() => void handleToggleTheme('dark')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                theme === 'dark'
                  ? 'bg-[#1E3B2D] text-white shadow-sm'
                  : 'text-[#466253] dark:text-[#96B3A2]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Dark Mode</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#E6EFE9] dark:border-[#1C3227]">
          <div className="flex items-start gap-3">
            <Bell className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80] mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-medium text-[#0F2419] dark:text-white">
                Recent Detection Notifications
              </p>
              <p className="text-xs text-[#4C6658] dark:text-[#96B3A2] mt-0.5">
                Show confirmation banners whenever a waste image or camera frame is saved to history.
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={notificationsEnabled}
            onClick={() => void handleToggleNotifications(!notificationsEnabled)}
            className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
              notificationsEnabled ? 'bg-[#15803D]' : 'bg-[#CBD8D0] dark:bg-[#253F32]'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                notificationsEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#0F2419] dark:text-white">Sign Out</p>
            <p className="text-xs text-[#4C6658] dark:text-[#96B3A2] mt-0.5">
              End your active session and revoke your authentication token on this server.
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-red-300 dark:border-red-900/70 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </section>

      {/* Transparent ML Model & YOLOv8 Pipeline Architecture */}
      {pipelineInfo && (
        <section className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-6 space-y-5">
          <div className="flex items-start gap-3">
            <Cpu className="w-5 h-5 text-[#15803D] dark:text-[#4ADE80] shrink-0 mt-0.5" />
            <div>
              <h3 className="font-display text-lg font-semibold text-[#0F2419] dark:text-white">
                Machine Learning Pipeline &amp; YOLOv8 Integration Status
              </h3>
              <p className="text-xs text-[#4C6658] dark:text-[#96B3A2] mt-1 leading-relaxed">
                Active Inference Engine:{' '}
                <strong className="text-[#0F2419] dark:text-white">
                  {pipelineInfo.active_engine}
                </strong>{' '}
                · Default Confidence Threshold:{' '}
                <span className="font-mono-tabular">
                  {Math.round(pipelineInfo.confidence_threshold_default * 100)}%
                </span>{' '}
                · NMS IoU Threshold:{' '}
                <span className="font-mono-tabular">{pipelineInfo.nms_iou_threshold}</span>
              </p>
              <p className="text-xs text-[#4C6658] dark:text-[#96B3A2] mt-1">
                Local Custom YOLOv8 Weights ({pipelineInfo.yolo_weights_path}):{' '}
                <strong className="text-[#0F2419] dark:text-white">
                  {pipelineInfo.yolo_weights_present
                    ? 'Found on disk'
                    : 'Not yet trained (run backend/ml_model/train.py on your labeled dataset to generate verified weights)'}
                </strong>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pipelineInfo.training_pipeline_steps.map((step) => (
              <div
                key={step.stage}
                className="p-4 rounded-xl bg-[#F5F9F6] dark:bg-[#0D1B14] border border-[#E2ECE5] dark:border-[#1C3328] space-y-1.5"
              >
                <p className="text-xs font-semibold text-[#0F2419] dark:text-white">
                  {step.stage}. {step.title}
                </p>
                <p className="text-xs text-[#4C6658] dark:text-[#96B3A2] leading-relaxed">
                  {step.description}
                </p>
                <p className="text-[11px] font-mono-tabular text-[#15803D] dark:text-[#4ADE80]">
                  {step.script_path}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
