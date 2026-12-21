import React, { useEffect, useState } from 'react';
import { User, Mail, Calendar, ScanSearch, Layers, Settings } from 'lucide-react';
import type { UserProfile } from '../types';
import type { NavPageId } from '../components/Sidebar';
import { api } from '../services/api';

interface ProfilePageProps {
  user: UserProfile;
  refreshTrigger: number;
  onNavigate: (page: NavPageId) => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({ user, refreshTrigger, onNavigate }) => {
  const [profile, setProfile] = useState<UserProfile>(user);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .getProfile()
      .then((res) => {
        if (active) setProfile(res.user);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTrigger]);

  const initials = profile.full_name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#0F2419] dark:text-white">
          My Profile
        </h2>
        <p className="text-sm text-[#4C6658] dark:text-[#9AB3A4] mt-1">
          Your account identity and cumulative smart waste detection statistics.
        </p>
      </div>

      {/* Identity Card */}
      <section className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-[#0C291C] text-[#86EFAC] font-display text-2xl font-bold flex items-center justify-center shrink-0">
            {initials || 'U'}
          </div>
          <div>
            <h3 className="font-display text-2xl font-bold text-[#0F2419] dark:text-white">
              {profile.full_name}
            </h3>
            <p className="text-sm text-[#4C6658] dark:text-[#9AB3A4] font-mono-tabular">
              @{profile.username}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#C6D9CE] dark:border-[#274636] text-sm font-medium text-[#1C3829] dark:text-[#D5E6DC] hover:bg-[#F0F7F2] dark:hover:bg-[#173024] transition-colors self-start sm:self-auto whitespace-nowrap cursor-pointer"
        >
          <Settings className="w-4 h-4" />
          <span>Edit Profile in Settings</span>
        </button>
      </section>

      {/* Account Information & Stats */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-6 space-y-4">
          <h4 className="font-display text-base font-semibold text-[#0F2419] dark:text-white">
            Account Information
          </h4>
          <dl className="divide-y divide-[#EAF1EC] dark:divide-[#1C3227] text-sm">
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[#4C6658] dark:text-[#96B3A2] flex items-center gap-2">
                <User className="w-4 h-4" />
                <span>Full Name</span>
              </dt>
              <dd className="font-medium text-[#0F2419] dark:text-white">{profile.full_name}</dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[#4C6658] dark:text-[#96B3A2] flex items-center gap-2">
                <Mail className="w-4 h-4" />
                <span>Email</span>
              </dt>
              <dd className="font-medium text-[#0F2419] dark:text-white break-all">
                {profile.email}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[#4C6658] dark:text-[#96B3A2] flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                <span>Account Created</span>
              </dt>
              <dd className="font-mono-tabular text-[#0F2419] dark:text-white">
                {new Date(profile.created_at).toLocaleDateString()}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-[#DCE7E0] dark:border-[#1E352A] bg-white dark:bg-[#102019] p-6 space-y-4">
          <h4 className="font-display text-base font-semibold text-[#0F2419] dark:text-white">
            Detection Activity Summary
          </h4>
          <dl className="divide-y divide-[#EAF1EC] dark:divide-[#1C3227] text-sm">
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[#4C6658] dark:text-[#96B3A2] flex items-center gap-2">
                <ScanSearch className="w-4 h-4" />
                <span>Total Detections</span>
              </dt>
              <dd className="font-mono-tabular text-lg font-bold text-[#15803D] dark:text-[#4ADE80]">
                {loading ? '—' : profile.total_detections ?? 0}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[#4C6658] dark:text-[#96B3A2] flex items-center gap-2">
                <Layers className="w-4 h-4" />
                <span>Total Waste Objects Analyzed</span>
              </dt>
              <dd className="font-mono-tabular text-lg font-bold text-[#0F2419] dark:text-white">
                {loading ? '—' : profile.total_objects_detected ?? 0}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[#4C6658] dark:text-[#96B3A2]">Most Common Waste</dt>
              <dd className="font-medium text-[#0F2419] dark:text-white">
                {loading ? '—' : profile.most_common_category || 'No detections yet'}
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </div>
  );
};
