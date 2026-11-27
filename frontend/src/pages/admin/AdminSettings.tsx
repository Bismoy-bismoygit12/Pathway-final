import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../../services/api';

export const AdminSettings: React.FC = () => {
  const [settings, setSettings] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/settings').then((res) => {
      if (res.success && res.data?.settings) {
        setSettings(res.data.settings);
      } else {
        setError(res.error || 'Failed to load settings.');
      }
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSaving(true);
    const res = await api.put('/admin/settings', settings);
    setSaving(false);
    if (res.success) {
      setSettings(res.data.settings);
      setFeedback('Platform settings validated and saved.');
    } else {
      setError(res.error || 'Failed to save settings.');
    }
  };

  if (!settings) return <div className="p-8 text-xs text-slate-500">Loading settings...</div>;

  return (
    <div className="space-y-6 max-w-2xl text-xs">
      <div>
        <h1 className="text-2xl font-extrabold">Platform Settings</h1>
        <p className="text-slate-500">Schema-validated configuration stored in MySQL platform_settings.</p>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{feedback}</span>
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
        <div>
          <label className="font-semibold block mb-1">Platform Site Name</label>
          <input value={settings.siteName || ''} onChange={(e) => setSettings({ ...settings, siteName: e.target.value })} className="w-full p-2.5 rounded-xl border" />
        </div>
        <div>
          <label className="font-semibold block mb-1">Support Email</label>
          <input type="email" value={settings.supportEmail || ''} onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })} className="w-full p-2.5 rounded-xl border" />
        </div>
        <div>
          <label className="font-semibold block mb-1">Emergency Helpline Phone</label>
          <input value={settings.emergencyPhone || ''} onChange={(e) => setSettings({ ...settings, emergencyPhone: e.target.value })} className="w-full p-2.5 rounded-xl border" />
        </div>
        <div>
          <label className="font-semibold block mb-1">Default Language</label>
          <select value={settings.defaultLanguage || 'en'} onChange={(e) => setSettings({ ...settings, defaultLanguage: e.target.value })} className="w-full p-2.5 rounded-xl border">
            <option value="en">English</option>
            <option value="bn">Bangla (বাংলা)</option>
          </select>
        </div>

        <div className="space-y-2.5 pt-2 border-t">
          {[
            { key: 'allowNewPatientRegistrations', label: 'Allow New Patient Registrations' },
            { key: 'allowDoctorApplications', label: 'Allow New Doctor Applications' },
            { key: 'requireEmailVerification', label: 'Require Email Verification for Accounts' },
            { key: 'maintenanceMode', label: 'Maintenance Mode' },
          ].map((item) => (
            <label key={item.key} className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(settings[item.key])}
                onChange={(e) => setSettings({ ...settings, [item.key]: e.target.checked })}
              />
              <span className="font-semibold">{item.label}</span>
            </label>
          ))}
        </div>

        <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-xl bg-blue-700 text-white font-semibold">
          {saving ? 'Saving...' : 'Save Platform Settings'}
        </button>
      </form>
    </div>
  );
};
