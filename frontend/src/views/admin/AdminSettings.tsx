'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Mail,
  Send,
  ShieldCheck,
  Copy,
  Check,
  Trash2,
  ChevronDown,
  ChevronUp
} from '@/lib/icons';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { FieldError } from '../../components/common/FieldError';
import { platformSettingsSchema, testEmailSchema, validateForm, type FieldErrors } from '../../lib/validation';

type EmailProvider = 'auto' | 'webhook' | 'resend' | 'brevo_api' | 'smtp' | 'disabled';

interface EmailGatewayState {
  provider: EmailProvider;
  fromEmail: string;
  fromName: string;
  smtpHost: string;
  smtpPort: number | string;
  smtpSecure: boolean;
  smtpUser: string;
  webhookUrl: string;
  hasSmtpPassword: boolean;
  hasApiKey: boolean;
  hasWebhookSecret: boolean;
  apiKeyPreview: string;
  smtpPasswordPreview: string;
  webhookSecretPreview: string;
  envFallbackProvider: string;
  envFromEmail: string;
  updatedBy: string | null;
  updatedAt: string | null;
}

const APPS_SCRIPT_SNIPPET = `function doPost(e) {
  var data = JSON.parse(e.postData.contents);
  if (data.secret !== "pathway-mail-2026") {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: "Unauthorized" }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  MailApp.sendEmail({
    to: data.to,
    subject: data.subject,
    htmlBody: data.html,
    body: data.text,
    name: data.fromName || "Pathway Healthcare"
  });
  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}`;

const PROVIDER_LABELS: Record<EmailProvider, string> = {
  auto: 'Auto (Saved Config -> Env Fallback)',
  webhook: 'HTTPS Webhook / Google Apps Script (Port 443)',
  resend: 'Resend API (re_... Key)',
  brevo_api: 'Brevo HTTP API (xkeysib-... Key)',
  smtp: 'Custom SMTP (Host / Port / User / Pass)',
  disabled: 'Disabled (Pause All Outgoing Emails)'
};

export const AdminSettings: React.FC = () => {
  const { currentUser } = useAuth();
  const canWrite = currentUser?.adminSubrole === 'super_admin' || !currentUser?.adminSubrole;

  const [settings, setSettings] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const [gateway, setGateway] = useState<EmailGatewayState | null>(null);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [smtpPasswordInput, setSmtpPasswordInput] = useState('');
  const [webhookSecretInput, setWebhookSecretInput] = useState('');
  const [clearFlags, setClearFlags] = useState({
    apiKey: false,
    smtpPassword: false,
    webhookSecret: false
  });
  const [savingGateway, setSavingGateway] = useState(false);
  const [gatewayFeedback, setGatewayFeedback] = useState('');
  const [gatewayError, setGatewayError] = useState('');

  const [testRecipient, setTestRecipient] = useState(currentUser?.email || '');
  const [testingEmail, setTestingEmail] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [showScriptHelp, setShowScriptHelp] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  useEffect(() => {
    Promise.all([api.get('/admin/settings'), api.get('/admin/settings/email-gateway')]).then(
      ([settingsRes, gatewayRes]) => {
        if (settingsRes.success && settingsRes.data?.settings) {
          setSettings(settingsRes.data.settings);
        } else {
          setError(settingsRes.error || 'Failed to load settings.');
        }

        if (gatewayRes.success && gatewayRes.data?.gateway) {
          setGateway(gatewayRes.data.gateway);
        } else {
          setGatewayError(gatewayRes.error || 'Failed to load email gateway configuration.');
        }
      }
    );
  }, []);

  useEffect(() => {
    if (!testRecipient && currentUser?.email) {
      setTestRecipient(currentUser.email);
    }
  }, [currentUser?.email, testRecipient]);

  const [settingsErrors, setSettingsErrors] = useState<FieldErrors>({});

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    const check = validateForm(platformSettingsSchema, {
      siteName: settings.siteName || '',
      supportEmail: settings.supportEmail || '',
      emergencyPhone: settings.emergencyPhone || '',
    });
    if (!check.ok) {
      setSettingsErrors(check.errors);
      setError(check.firstError);
      return;
    }
    setSettingsErrors({});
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

  const handleSaveGateway = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gateway) return;
    setGatewayError('');
    setGatewayFeedback('');
    setTestResult(null);
    setSavingGateway(true);

    const payload: Record<string, any> = {
      provider: gateway.provider,
      fromEmail: gateway.fromEmail,
      fromName: gateway.fromName,
      smtpHost: gateway.smtpHost,
      smtpPort: gateway.smtpPort === '' ? 587 : Number(gateway.smtpPort),
      smtpSecure: gateway.smtpSecure,
      smtpUser: gateway.smtpUser,
      webhookUrl: gateway.webhookUrl,
      clearApiKey: clearFlags.apiKey,
      clearSmtpPassword: clearFlags.smtpPassword,
      clearWebhookSecret: clearFlags.webhookSecret
    };

    if (apiKeyInput.trim()) payload.apiKey = apiKeyInput.trim();
    if (smtpPasswordInput.trim()) payload.smtpPassword = smtpPasswordInput.trim();
    if (webhookSecretInput.trim()) payload.webhookSecret = webhookSecretInput.trim();

    const res = await api.put('/admin/settings/email-gateway', payload);
    setSavingGateway(false);

    if (res.success && res.data?.gateway) {
      setGateway(res.data.gateway);
      setApiKeyInput('');
      setSmtpPasswordInput('');
      setWebhookSecretInput('');
      setClearFlags({ apiKey: false, smtpPassword: false, webhookSecret: false });
      setGatewayFeedback(res.data.message || 'Email gateway saved.');
    } else {
      setGatewayError(res.error || 'Failed to save email gateway.');
    }
  };

  const handleSendTest = async () => {
    if (!testRecipient.trim()) return;
    const check = validateForm(testEmailSchema, { to: testRecipient });
    if (!check.ok) {
      setTestResult({ ok: false, text: check.firstError });
      return;
    }
    setTestingEmail(true);
    setTestResult(null);
    const res = await api.post('/admin/settings/email-gateway/test', {
      to: testRecipient.trim()
    });
    setTestingEmail(false);
    if (res.success) {
      setTestResult({
        ok: true,
        text: res.data?.message || `Test email sent to ${testRecipient.trim()}.`
      });
    } else {
      setTestResult({
        ok: false,
        text: res.error || 'Test email delivery failed.'
      });
    }
  };

  const handleCopySnippet = () => {
    navigator.clipboard.writeText(APPS_SCRIPT_SNIPPET);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2000);
  };

  if (!settings && !error) {
    return <div className="p-8 text-xs text-slate-500">Loading settings...</div>;
  }

  const showWebhookFields = gateway && (gateway.provider === 'webhook' || gateway.provider === 'auto');
  const showApiFields =
    gateway && (gateway.provider === 'resend' || gateway.provider === 'brevo_api' || gateway.provider === 'auto');
  const showSmtpFields = gateway && (gateway.provider === 'smtp' || gateway.provider === 'auto');

  return (
    <div className="space-y-6 max-w-5xl text-xs">
      <div>
        <h1 className="text-2xl font-extrabold">Platform Settings</h1>
        <p className="text-slate-500">
          Schema-validated configuration and dynamic Email Gateway stored securely in MySQL.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* General Platform Config */}
        <div className="space-y-4">
          {feedback && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {settings && (
            <form
              onSubmit={handleSave}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4"
            >
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">General Settings</h2>

              <div>
                <label className="font-semibold block mb-1">Platform Site Name</label>
                <input aria-invalid={!!settingsErrors.siteName}
                  value={settings.siteName || ''}
                  onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
                  className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <FieldError message={settingsErrors.siteName} />
              </div>
              <div>
                <label className="font-semibold block mb-1">Support Email</label>
                <input aria-invalid={!!settingsErrors.supportEmail}
                  type="email"
                  value={settings.supportEmail || ''}
                  onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                  className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <FieldError message={settingsErrors.supportEmail} />
              </div>
              <div>
                <label className="font-semibold block mb-1">Emergency Helpline Phone</label>
                <input aria-invalid={!!settingsErrors.emergencyPhone}
                  value={settings.emergencyPhone || ''}
                  onChange={(e) => setSettings({ ...settings, emergencyPhone: e.target.value })}
                  className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <FieldError message={settingsErrors.emergencyPhone} />
              </div>
              <div>
                <label className="font-semibold block mb-1">Default Language</label>
                <select
                  value={settings.defaultLanguage || 'en'}
                  onChange={(e) => setSettings({ ...settings, defaultLanguage: e.target.value })}
                  className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="en">English</option>
                  <option value="bn">Bangla (বাংলা)</option>
                </select>
              </div>

              <div className="space-y-2.5 pt-2 border-t dark:border-slate-800">
                {[
                  { key: 'allowNewPatientRegistrations', label: 'Allow New Patient Registrations' },
                  { key: 'allowDoctorApplications', label: 'Allow New Doctor Applications' },
                  { key: 'requireEmailVerification', label: 'Require Email Verification for Accounts' },
                  { key: 'maintenanceMode', label: 'Maintenance Mode' }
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

              <button
                type="submit"
                disabled={saving || !canWrite}
                className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-semibold cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Platform Settings'}
              </button>
            </form>
          )}
        </div>

        {/* Dynamic Email Gateway Config */}
        <div className="space-y-4">
          {gatewayFeedback && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{gatewayFeedback}</span>
            </div>
          )}
          {gatewayError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{gatewayError}</span>
            </div>
          )}

          {gateway && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <Mail className="w-4 h-4 text-blue-600" />
                    <span>Email Gateway (Dynamic)</span>
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    API keys & passwords are AES-256 encrypted before saving to MySQL.
                  </p>
                </div>

                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-[11px] font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>
                    {gateway.provider === 'auto'
                      ? `Auto (Env: ${gateway.envFallbackProvider})`
                      : gateway.provider}
                  </span>
                </span>
              </div>

              <form onSubmit={handleSaveGateway} className="space-y-4">
                <div>
                  <label className="font-semibold block mb-1">Active Email Provider</label>
                  <select
                    value={gateway.provider}
                    onChange={(e) => setGateway({ ...gateway, provider: e.target.value as EmailProvider })}
                    className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {(Object.keys(PROVIDER_LABELS) as EmailProvider[]).map((key) => (
                      <option key={key} value={key}>
                        {PROVIDER_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </div>

                {gateway.provider !== 'disabled' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-semibold block mb-1">Sender (From) Email</label>
                      <input
                        type="email"
                        placeholder={gateway.envFromEmail || 'no-reply@yourdomain.com'}
                        value={gateway.fromEmail}
                        onChange={(e) => setGateway({ ...gateway, fromEmail: e.target.value })}
                        className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                    <div>
                      <label className="font-semibold block mb-1">Sender Name</label>
                      <input
                        type="text"
                        placeholder="Pathway Healthcare"
                        value={gateway.fromName}
                        onChange={(e) => setGateway({ ...gateway, fromName: e.target.value })}
                        className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                  </div>
                )}

                {showWebhookFields && (
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        HTTPS Webhook / Google Apps Script
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowScriptHelp(!showScriptHelp)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                      >
                        <span>Apps Script Guide</span>
                        {showScriptHelp ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    {showScriptHelp && (
                      <div className="p-3 rounded-xl bg-slate-900 text-slate-100 text-[11px] space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-300 font-semibold">
                            Paste in script.google.com &rarr; Deploy as Web App (Anyone):
                          </span>
                          <button
                            type="button"
                            onClick={handleCopySnippet}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                          >
                            {copiedScript ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedScript ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                        <pre className="overflow-x-auto text-[10px] leading-relaxed text-sky-200">{APPS_SCRIPT_SNIPPET}</pre>
                      </div>
                    )}

                    <div>
                      <label className="font-semibold block mb-1">Webhook URL (HTTPS)</label>
                      <input
                        type="url"
                        placeholder="https://script.google.com/macros/s/.../exec"
                        value={gateway.webhookUrl}
                        onChange={(e) => setGateway({ ...gateway, webhookUrl: e.target.value })}
                        className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-semibold">Webhook Secret (optional)</label>
                        {gateway.hasWebhookSecret && !clearFlags.webhookSecret && (
                          <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-700">
                            <span>Saved ({gateway.webhookSecretPreview})</span>
                            <button
                              type="button"
                              onClick={() => setClearFlags({ ...clearFlags, webhookSecret: true })}
                              className="text-rose-600 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" /> Clear
                            </button>
                          </span>
                        )}
                      </div>
                      <input
                        type="password"
                        placeholder={
                          clearFlags.webhookSecret
                            ? 'Will be cleared on save'
                            : gateway.hasWebhookSecret
                            ? 'Leave blank to keep saved secret'
                            : 'e.g. pathway-mail-2026'
                        }
                        value={webhookSecretInput}
                        onChange={(e) => {
                          setWebhookSecretInput(e.target.value);
                          if (clearFlags.webhookSecret) setClearFlags({ ...clearFlags, webhookSecret: false });
                        }}
                        className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                  </div>
                )}

                {showApiFields && (
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-800 dark:text-slate-200">
                        {gateway.provider === 'brevo_api'
                          ? 'Brevo API Key (xkeysib-...)'
                          : gateway.provider === 'resend'
                          ? 'Resend API Key (re_...)'
                          : 'Resend / Brevo API Key'}
                      </label>
                      {gateway.hasApiKey && !clearFlags.apiKey && (
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-700">
                          <span>Saved ({gateway.apiKeyPreview})</span>
                          <button
                            type="button"
                            onClick={() => setClearFlags({ ...clearFlags, apiKey: true })}
                            className="text-rose-600 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" /> Clear
                          </button>
                        </span>
                      )}
                    </div>
                    <input
                      type="password"
                      placeholder={
                        clearFlags.apiKey
                          ? 'Will be cleared on save'
                          : gateway.hasApiKey
                          ? 'Leave blank to keep saved API key'
                          : 'Paste re_... or xkeysib-...'
                      }
                      value={apiKeyInput}
                      onChange={(e) => {
                        setApiKeyInput(e.target.value);
                        if (clearFlags.apiKey) setClearFlags({ ...clearFlags, apiKey: false });
                      }}
                      className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                )}

                {showSmtpFields && (
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-bold text-slate-800 dark:text-slate-200">SMTP Configuration</div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setGateway({
                              ...gateway,
                              provider: 'smtp',
                              smtpHost: 'smtp.gmail.com',
                              smtpPort: 465,
                              smtpSecure: true
                            })
                          }
                          className="px-2.5 py-1 rounded-lg border border-blue-600 text-blue-700 dark:text-blue-300 text-[11px] font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                        >
                          Use Gmail (465 SSL)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setGateway({
                              ...gateway,
                              provider: 'smtp',
                              smtpHost: 'smtp.gmail.com',
                              smtpPort: 587,
                              smtpSecure: false
                            })
                          }
                          className="px-2.5 py-1 rounded-lg border border-slate-400 text-slate-700 dark:text-slate-300 text-[11px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          Gmail (587 STARTTLS)
                        </button>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      Gmail: Username = your full Gmail address. Password = a 16-character App Password
                      (Google Account &gt; Security &gt; 2-Step Verification &gt; App passwords), not your normal
                      password. Spaces are removed automatically. Sender Email should be the same Gmail address.
                      The password is stored encrypted and is never shown again.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="font-semibold block mb-1">SMTP Host</label>
                        <input
                          type="text"
                          placeholder="smtp.gmail.com"
                          value={gateway.smtpHost}
                          onChange={(e) => setGateway({ ...gateway, smtpHost: e.target.value })}
                          className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <label className="font-semibold block mb-1">Port</label>
                        <input
                          type="number"
                          min={1}
                          max={65535}
                          value={gateway.smtpPort}
                          onChange={(e) => {
                            const value = e.target.value;
                            const portNum = Number(value);
                            setGateway({
                              ...gateway,
                              smtpPort: value,
                              smtpSecure: portNum === 465 ? true : portNum === 587 ? false : gateway.smtpSecure
                            });
                          }}
                          className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="font-semibold block mb-1">SMTP Username</label>
                        <input
                          type="text"
                          placeholder="you@gmail.com"
                          value={gateway.smtpUser}
                          onChange={(e) => setGateway({ ...gateway, smtpUser: e.target.value })}
                          className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="font-semibold">SMTP Password</label>
                          {gateway.hasSmtpPassword && !clearFlags.smtpPassword && (
                            <button
                              type="button"
                              onClick={() => setClearFlags({ ...clearFlags, smtpPassword: true })}
                              className="text-[11px] text-rose-600 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" /> Clear
                            </button>
                          )}
                        </div>
                        <input
                          type="password"
                          placeholder={
                            clearFlags.smtpPassword
                              ? 'Will be cleared on save'
                              : gateway.hasSmtpPassword
                              ? `Saved (${gateway.smtpPasswordPreview})`
                              : 'Gmail App Password (16 chars) / SMTP key'
                          }
                          value={smtpPasswordInput}
                          onChange={(e) => {
                            setSmtpPasswordInput(e.target.value);
                            if (clearFlags.smtpPassword) setClearFlags({ ...clearFlags, smtpPassword: false });
                          }}
                          className="w-full p-2.5 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                    </div>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(gateway.smtpSecure)}
                        onChange={(e) =>
                          setGateway({
                            ...gateway,
                            smtpSecure: e.target.checked,
                            smtpPort: e.target.checked ? 465 : 587
                          })
                        }
                      />
                      <span className="font-semibold">Use SSL/TLS directly (Port 465). Off = STARTTLS (Port 587)</span>
                    </label>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={savingGateway || !canWrite}
                    className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-semibold cursor-pointer"
                  >
                    {savingGateway ? 'Saving...' : 'Save Email Gateway'}
                  </button>
                  {gateway.updatedAt && (
                    <span className="text-[11px] text-slate-400">
                      Updated {new Date(gateway.updatedAt).toLocaleString()}
                    </span>
                  )}
                </div>
              </form>

              {/* Live Test Email Runner */}
              <div className="pt-4 border-t dark:border-slate-800 space-y-2.5">
                <label className="font-bold block text-slate-800 dark:text-slate-200">
                  Send Live Test Email (Save Gateway First)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    value={testRecipient}
                    onChange={(e) => setTestRecipient(e.target.value)}
                    placeholder="recipient@gmail.com"
                    className="flex-1 p-2.5 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-950 min-w-0"
                  />
                  <button
                    type="button"
                    disabled={testingEmail || !canWrite || !testRecipient.trim()}
                    onClick={handleSendTest}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-blue-600 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 font-semibold disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{testingEmail ? 'Sending...' : 'Send Test Email'}</span>
                  </button>
                </div>

                {testResult && (
                  <div
                    className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                      testResult.ok
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    {testResult.ok ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <span className="break-words min-w-0">{testResult.text}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
