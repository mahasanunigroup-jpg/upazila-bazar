import { Lock } from "lucide-react";

export default function PasswordChangeSection({ formData, onChange }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-gray-100">
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          বর্তমান পাসওয়ার্ড *
        </label>
        <div className="relative">
          <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="password"
            name="currentPassword"
            required
            placeholder="••••••••"
            value={formData.currentPassword}
            onChange={onChange}
            className="w-full rounded-lg border border-gray-300 pl-9 pr-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">
          নতুন পাসওয়ার্ড *
        </label>
        <div className="relative">
          <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="password"
            name="newPassword"
            required
            minLength={6}
            placeholder="কমপক্ষে ৬ অক্ষর"
            value={formData.newPassword}
            onChange={onChange}
            className="w-full rounded-lg border border-gray-300 pl-9 pr-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
