'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, CreditCard, MessageSquare, Image as ImageIcon, Plus, Trash2, Send, Bot } from '@/lib/icons';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

type Msg = { ok: boolean; text: string } | null;

const inputCls = 'w-full p-2.5 rounded-xl border dark:border-slate-700 bg-white dark:bg-slate-950 text-sm';
const labelCls = 'block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1';
const cardCls = 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4';

const Notice: React.FC<{ msg: Msg }> = ({ msg }) =>
  msg ? (
    <div
      className={`p-3 rounded-xl text-xs flex items-start gap-2 ${
        msg.ok ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300' : 'bg-rose-50 text-rose-800 dark:bg-rose-950/30 dark:text-rose-300'
      }`}
    >
      {msg.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
      <span className="whitespace-pre-wrap break-all">{msg.text}</span>
    </div>
  ) : null;

const SecretInput: React.FC<{
  label: string;
  isSet?: boolean;
  preview?: string;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}> = ({ label, isSet, preview, value, onChange, disabled }) => (
  <div>
    <label className={labelCls}>
      {label} {isSet && <span className="font-normal text-emerald-600">(saved: {preview})</span>}
    </label>
    <input
      type="password"
      autoComplete="new-password"
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      placeholder={isSet ? 'Leave empty to keep the saved value' : ''}
      className={inputCls}
    />
  </div>
);

/* ------------------------------------------------------------------ */
/* Payment gateway                                                      */
/* ------------------------------------------------------------------ */

const PaymentGatewayCard: React.FC<{ canWrite: boolean }> = ({ canWrite }) => {
  const [cfg, setCfg] = useState<any>(null);
  const [secrets, setSecrets] = useState({ appSecret: '', password: '' });
  const [msg, setMsg] = useState<Msg>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const res = await api.get('/admin/settings/payment-gateway');
    if (res.success) setCfg(res.data.config);
    else setMsg({ ok: false, text: res.error || 'Failed to load.' });
  };
  useEffect(() => {
    load();
  }, []);

  if (!cfg) return <div className={cardCls}>Loading payment gateway...</div>;

  const setMethod = (key: string, patch: any) =>
    setCfg((c: any) => ({ ...c, methods: { ...c.methods, [key]: { ...c.methods[key], ...patch } } }));
  const setBkashApi = (patch: any) =>
    setCfg((c: any) => ({
      ...c,
      methods: { ...c.methods, bkash: { ...c.methods.bkash, api: { ...c.methods.bkash.api, ...patch } } },
    }));
  const setPlan = (i: number, patch: any) =>
    setCfg((c: any) => ({ ...c, subscriptionPlans: c.subscriptionPlans.map((p: any, idx: number) => (idx === i ? { ...p, ...patch } : p)) }));

  const save = async () => {
    setSaving(true);
    setMsg(null);
    const bk = cfg.methods.bkash;
    const body = {
      methods: {
        bkash: {
          enabled: bk.enabled,
          mode: bk.mode,
          accountType: bk.accountType,
          merchantNumber: bk.merchantNumber,
          displayName: bk.displayName,
          instructionsEn: bk.instructionsEn,
          instructionsBn: bk.instructionsBn,
          api: {
            sandbox: bk.api.sandbox,
            baseUrl: bk.api.baseUrl,
            appKey: bk.api.appKey,
            username: bk.api.username,
            appSecret: secrets.appSecret,
            password: secrets.password,
          },
        },
        nagad: { ...cfg.methods.nagad },
        cash: { ...cfg.methods.cash },
      },
      subscriptionPlans: cfg.subscriptionPlans.map((p: any) => ({ ...p, months: Number(p.months), priceBdt: Number(p.priceBdt) })),
    };
    const res = await api.put('/admin/settings/payment-gateway', body);
    setSaving(false);
    if (res.success) {
      setCfg(res.data.config);
      setSecrets({ appSecret: '', password: '' });
      setMsg({ ok: true, text: 'Payment gateway saved. Patients see the change right away.' });
    } else {
      setMsg({ ok: false, text: res.error || 'Save failed.' });
    }
  };

  const testBkash = async () => {
    setMsg(null);
    const res = await api.post('/admin/settings/payment-gateway/test-bkash', {});
    setMsg({ ok: res.success, text: res.success ? res.data?.message : res.error || 'Test failed.' });
  };

  const walletBlock = (key: 'bkash' | 'nagad', name: string) => {
    const m = cfg.methods[key];
    return (
      <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold">{name}</h3>
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input type="checkbox" disabled={!canWrite} checked={m.enabled} onChange={(e) => setMethod(key, { enabled: e.target.checked })} />
            Enabled
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className={labelCls}>How it works</label>
            <select disabled={!canWrite} value={m.mode} onChange={(e) => setMethod(key, { mode: e.target.value })} className={inputCls}>
              <option value="manual">Manual: customer sends money, you verify TrxID</option>
              {key === 'bkash' && <option value="api">Automatic: bKash Merchant API (checkout)</option>}
            </select>
          </div>
          <div>
            <label className={labelCls}>{name} number</label>
            <input
              disabled={!canWrite}
              value={m.merchantNumber}
              onChange={(e) => setMethod(key, { merchantNumber: e.target.value })}
              placeholder="01XXXXXXXXX"
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>Account type</label>
            <select disabled={!canWrite} value={m.accountType} onChange={(e) => setMethod(key, { accountType: e.target.value })} className={inputCls}>
              <option value="personal">Personal (Send Money)</option>
              <option value="agent">Agent (Cash Out)</option>
              <option value="merchant">Merchant (Payment)</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Extra instructions (English)</label>
            <textarea disabled={!canWrite} rows={2} value={m.instructionsEn} onChange={(e) => setMethod(key, { instructionsEn: e.target.value })} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Extra instructions (বাংলা)</label>
            <textarea disabled={!canWrite} rows={2} value={m.instructionsBn} onChange={(e) => setMethod(key, { instructionsBn: e.target.value })} className={inputCls} />
          </div>
        </div>

        {key === 'bkash' && m.mode === 'api' && (
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 space-y-3">
            <p className="text-xs text-slate-500">
              From your bKash Merchant (PGW) account. Customers are sent to the bKash page and the payment is confirmed automatically.
            </p>
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input type="checkbox" disabled={!canWrite} checked={m.api.sandbox} onChange={(e) => setBkashApi({ sandbox: e.target.checked })} />
              Sandbox / test mode (turn off when bKash gives you live keys)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>App Key</label>
                <input disabled={!canWrite} value={m.api.appKey} onChange={(e) => setBkashApi({ appKey: e.target.value })} className={inputCls} />
              </div>
              <SecretInput label="App Secret" isSet={m.api.appSecretSet} preview={m.api.appSecretPreview} value={secrets.appSecret} disabled={!canWrite} onChange={(v) => setSecrets((s) => ({ ...s, appSecret: v }))} />
              <div>
                <label className={labelCls}>Username</label>
                <input disabled={!canWrite} value={m.api.username} onChange={(e) => setBkashApi({ username: e.target.value })} className={inputCls} />
              </div>
              <SecretInput label="Password" isSet={m.api.passwordSet} preview={m.api.passwordPreview} value={secrets.password} disabled={!canWrite} onChange={(v) => setSecrets((s) => ({ ...s, password: v }))} />
            </div>
            <div>
              <label className={labelCls}>API base URL (optional, leave empty for default)</label>
              <input
                disabled={!canWrite}
                value={m.api.baseUrl}
                onChange={(e) => setBkashApi({ baseUrl: e.target.value })}
                placeholder={m.api.sandbox ? cfg.bkashDefaultUrls?.sandbox : cfg.bkashDefaultUrls?.live}
                className={`${inputCls} font-mono text-xs`}
              />
            </div>
            <button type="button" onClick={testBkash} className="px-3 py-2 rounded-xl border text-xs font-semibold">
              Test saved bKash credentials
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={cardCls}>
      <div className="flex items-center gap-2">
        <CreditCard className="w-5 h-5 text-blue-600" />
        <h2 className="text-lg font-bold">Payment Gateway</h2>
      </div>
      <p className="text-xs text-slate-500">
        Turn on bKash or Nagad and put your number. Patients send money to it and type the Transaction ID. You approve it in
        Admin &gt; Payments. For bKash you can later switch to the automatic Merchant API.
      </p>

      {walletBlock('bkash', 'bKash')}
      {walletBlock('nagad', 'Nagad')}

      <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <div>
          <h3 className="font-bold">Pay at clinic</h3>
          <p className="text-xs text-slate-500">Lets patients pay the consultation fee in cash on the visit day.</p>
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold">
          <input type="checkbox" disabled={!canWrite} checked={cfg.methods.cash.enabled} onChange={(e) => setMethod('cash', { enabled: e.target.checked })} />
          Enabled
        </label>
      </div>

      <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
        <h3 className="font-bold">Premium membership prices</h3>
        {cfg.subscriptionPlans.map((p: any, i: number) => (
          <div key={i} className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-end">
            <div>
              <label className={labelCls}>Plan id</label>
              <input disabled={!canWrite} value={p.id} onChange={(e) => setPlan(i, { id: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Months</label>
              <input disabled={!canWrite} type="number" min={1} value={p.months} onChange={(e) => setPlan(i, { months: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Price (৳)</label>
              <input disabled={!canWrite} type="number" min={1} value={p.priceBdt} onChange={(e) => setPlan(i, { priceBdt: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Label (EN)</label>
              <input disabled={!canWrite} value={p.labelEn} onChange={(e) => setPlan(i, { labelEn: e.target.value })} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Label (বাংলা)</label>
              <input disabled={!canWrite} value={p.labelBn} onChange={(e) => setPlan(i, { labelBn: e.target.value })} className={inputCls} />
            </div>
            <div className="flex gap-2">
              <div className="flex-1">
                <label className={labelCls}>Badge</label>
                <input disabled={!canWrite} value={p.badge || ''} onChange={(e) => setPlan(i, { badge: e.target.value })} className={inputCls} />
              </div>
              {canWrite && cfg.subscriptionPlans.length > 1 && (
                <button
                  type="button"
                  title="Remove plan"
                  onClick={() => setCfg((c: any) => ({ ...c, subscriptionPlans: c.subscriptionPlans.filter((_: any, idx: number) => idx !== i) }))}
                  className="self-end p-2.5 rounded-xl border text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
        {canWrite && cfg.subscriptionPlans.length < 6 && (
          <button
            type="button"
            onClick={() =>
              setCfg((c: any) => ({
                ...c,
                subscriptionPlans: [...c.subscriptionPlans, { id: `plan${c.subscriptionPlans.length + 1}`, months: 6, priceBdt: 250, labelEn: '6 Months', labelBn: '৬ মাস', badge: '' }],
              }))
            }
            className="px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add plan
          </button>
        )}
      </div>

      <Notice msg={msg} />
      {canWrite && (
        <button type="button" disabled={saving} onClick={save} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold">
          {saving ? 'Saving...' : 'Save payment gateway'}
        </button>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* SMS gateway                                                          */
/* ------------------------------------------------------------------ */

const SmsGatewayCard: React.FC<{ canWrite: boolean }> = ({ canWrite }) => {
  const [cfg, setCfg] = useState<any>(null);
  const [apiKey, setApiKey] = useState('');
  const [testTo, setTestTo] = useState('');
  const [msg, setMsg] = useState<Msg>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/admin/settings/sms-gateway').then((res) => {
      if (res.success) setCfg(res.data.config);
      else setMsg({ ok: false, text: res.error || 'Failed to load.' });
    });
  }, []);

  if (!cfg) return <div className={cardCls}>Loading SMS gateway...</div>;

  const setCustom = (patch: any) => setCfg((c: any) => ({ ...c, custom: { ...c.custom, ...patch } }));
  const setEvent = (k: string, v: boolean) => setCfg((c: any) => ({ ...c, events: { ...c.events, [k]: v } }));

  const save = async () => {
    setSaving(true);
    setMsg(null);
    const res = await api.put('/admin/settings/sms-gateway', {
      provider: cfg.provider,
      senderId: cfg.senderId,
      apiUrl: cfg.apiUrl,
      apiKey,
      custom: cfg.custom,
      events: cfg.events,
    });
    setSaving(false);
    if (res.success) {
      setCfg(res.data.config);
      setApiKey('');
      setMsg({ ok: true, text: 'SMS gateway saved.' });
    } else setMsg({ ok: false, text: res.error || 'Save failed.' });
  };

  const sendTest = async () => {
    setMsg(null);
    const res = await api.post('/admin/settings/sms-gateway/test', { to: testTo });
    const providerText = res.data?.providerResponse ? `\nProvider said: ${res.data.providerResponse}` : '';
    setMsg({ ok: res.success, text: (res.success ? res.data?.message : res.error || 'Test failed.') + providerText });
  };

  return (
    <div className={cardCls}>
      <div className="flex items-center gap-2">
        <MessageSquare className="w-5 h-5 text-blue-600" />
        <h2 className="text-lg font-bold">SMS Gateway</h2>
      </div>
      <p className="text-xs text-slate-500">
        Pick your SMS company and paste the API key. Choose "Custom HTTP" for any other provider. Patients get an SMS when
        their payment is approved or rejected and when a doctor confirms their appointment.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className={labelCls}>Provider</label>
          <select disabled={!canWrite} value={cfg.provider} onChange={(e) => setCfg({ ...cfg, provider: e.target.value })} className={inputCls}>
            <option value="disabled">Disabled (no SMS)</option>
            <option value="bulksmsbd">BulkSMSBD</option>
            <option value="sms_net_bd">Alpha SMS (sms.net.bd)</option>
            <option value="custom_http">Custom HTTP (any provider)</option>
          </select>
        </div>
        <SecretInput label="API key" isSet={cfg.apiKeySet} preview={cfg.apiKeyPreview} value={apiKey} disabled={!canWrite} onChange={setApiKey} />
        <div>
          <label className={labelCls}>Sender ID / masking</label>
          <input disabled={!canWrite} value={cfg.senderId} onChange={(e) => setCfg({ ...cfg, senderId: e.target.value })} className={inputCls} />
        </div>
      </div>

      {cfg.provider !== 'disabled' && (
        <div>
          <label className={labelCls}>API URL {cfg.provider !== 'custom_http' && '(optional, leave empty for default)'}</label>
          <input
            disabled={!canWrite}
            value={cfg.apiUrl}
            onChange={(e) => setCfg({ ...cfg, apiUrl: e.target.value })}
            placeholder={cfg.providerDefaultUrls?.[cfg.provider] || 'https://your-sms-provider.com/api/send'}
            className={`${inputCls} font-mono text-xs`}
          />
        </div>
      )}

      {cfg.provider === 'custom_http' && (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className={labelCls}>Method</label>
            <select disabled={!canWrite} value={cfg.custom.method} onChange={(e) => setCustom({ method: e.target.value })} className={inputCls}>
              <option>POST</option>
              <option>GET</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Body format</label>
            <select disabled={!canWrite} value={cfg.custom.bodyFormat} onChange={(e) => setCustom({ bodyFormat: e.target.value })} className={inputCls}>
              <option value="form">Form</option>
              <option value="json">JSON</option>
            </select>
          </div>
          {(['toParam', 'messageParam', 'apiKeyParam', 'senderParam'] as const).map((k) => (
            <div key={k}>
              <label className={labelCls}>
                {{ toParam: 'Number field', messageParam: 'Message field', apiKeyParam: 'API key field', senderParam: 'Sender field' }[k]}
              </label>
              <input disabled={!canWrite} value={cfg.custom[k]} onChange={(e) => setCustom({ [k]: e.target.value })} className={inputCls} />
            </div>
          ))}
          <div className="col-span-2">
            <label className={labelCls}>Extra fields (a=1&b=2)</label>
            <input disabled={!canWrite} value={cfg.custom.extraParams} onChange={(e) => setCustom({ extraParams: e.target.value })} className={inputCls} />
          </div>
          <div className="col-span-2">
            <label className={labelCls}>Success text in response (optional)</label>
            <input disabled={!canWrite} value={cfg.custom.successContains} onChange={(e) => setCustom({ successContains: e.target.value })} className={inputCls} />
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-4 text-xs">
        {[
          ['paymentVerified', 'Payment approved'],
          ['paymentRejected', 'Payment rejected'],
          ['appointmentConfirmed', 'Appointment confirmed'],
          ['riskAlert', 'AI risk alert to trusted contacts'],
        ].map(([k, label]) => (
          <label key={k} className="flex items-center gap-2 font-semibold">
            <input type="checkbox" disabled={!canWrite} checked={Boolean(cfg.events?.[k])} onChange={(e) => setEvent(k, e.target.checked)} />
            SMS on {label}
          </label>
        ))}
      </div>

      <Notice msg={msg} />
      {canWrite && (
        <div className="flex flex-col sm:flex-row gap-3">
          <button type="button" disabled={saving} onClick={save} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold">
            {saving ? 'Saving...' : 'Save SMS gateway'}
          </button>
          <div className="flex gap-2 flex-1">
            <input value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="01XXXXXXXXX" className={`${inputCls} font-mono`} />
            <button type="button" onClick={sendTest} className="px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap">
              <Send className="w-3.5 h-3.5" /> Send test SMS
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Image storage (Cloudinary)                                           */
/* ------------------------------------------------------------------ */

const StorageCard: React.FC<{ canWrite: boolean }> = ({ canWrite }) => {
  const [cfg, setCfg] = useState<any>(null);
  const [secret, setSecret] = useState('');
  const [msg, setMsg] = useState<Msg>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/admin/settings/storage').then((res) => {
      if (res.success) setCfg(res.data.config);
      else setMsg({ ok: false, text: res.error || 'Failed to load.' });
    });
  }, []);

  if (!cfg) return <div className={cardCls}>Loading image storage...</div>;

  const save = async () => {
    setSaving(true);
    setMsg(null);
    const res = await api.put('/admin/settings/storage', {
      enabled: cfg.enabled,
      cloudName: cfg.cloudName,
      apiKey: cfg.apiKey,
      apiSecret: secret,
    });
    setSaving(false);
    if (res.success) {
      setCfg(res.data.config);
      setSecret('');
      setMsg({ ok: true, text: 'Saved. New uploads now go to Cloudinary and stay after every redeploy.' });
    } else setMsg({ ok: false, text: res.error || 'Save failed.' });
  };

  const sourceText =
    cfg.activeSource === 'admin_panel'
      ? 'Cloudinary is ON (keys from this page).'
      : cfg.activeSource === 'env'
        ? 'Cloudinary is ON (keys from Railway variables).'
        : 'Cloudinary is OFF. Uploaded images are saved on the server and are lost on every redeploy.';

  return (
    <div className={cardCls}>
      <div className="flex items-center gap-2">
        <ImageIcon className="w-5 h-5 text-blue-600" />
        <h2 className="text-lg font-bold">Image Storage (Cloudinary)</h2>
      </div>
      <div
        className={`p-3 rounded-xl text-xs font-semibold ${
          cfg.activeSource === 'none' ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-800'
        }`}
      >
        {sourceText}
      </div>
      <p className="text-xs text-slate-500">
        Make a free account at cloudinary.com, open the Dashboard, and copy Cloud name, API Key and API Secret here. Keys are
        checked with Cloudinary before saving. After saving, upload again any image marked "missing" in the Media Library.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className={labelCls}>Cloud name</label>
          <input disabled={!canWrite} value={cfg.cloudName} onChange={(e) => setCfg({ ...cfg, cloudName: e.target.value })} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>API Key</label>
          <input disabled={!canWrite} value={cfg.apiKey} onChange={(e) => setCfg({ ...cfg, apiKey: e.target.value })} className={inputCls} />
        </div>
        <SecretInput label="API Secret" isSet={cfg.apiSecretSet} preview={cfg.apiSecretPreview} value={secret} disabled={!canWrite} onChange={setSecret} />
      </div>
      <label className="flex items-center gap-2 text-xs font-semibold">
        <input type="checkbox" disabled={!canWrite} checked={cfg.enabled} onChange={(e) => setCfg({ ...cfg, enabled: e.target.checked })} />
        Use these keys
      </label>
      <Notice msg={msg} />
      {canWrite && (
        <button type="button" disabled={saving} onClick={save} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold">
          {saving ? 'Checking keys...' : 'Save image storage'}
        </button>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* AI Companion (Gemini / OpenAI)                                       */
/* ------------------------------------------------------------------ */

const AiChatCard: React.FC<{ canWrite: boolean }> = ({ canWrite }) => {
  const [cfg, setCfg] = useState<any>(null);
  const [keys, setKeys] = useState({ geminiApiKey: '', openaiApiKey: '' });
  const [msg, setMsg] = useState<Msg>(null);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    api.get('/admin/settings/ai-chat').then((res) => {
      if (res.success) setCfg(res.data.config);
      else setMsg({ ok: false, text: res.error || 'Failed to load.' });
    });
  }, []);

  if (!cfg) return <div className={cardCls}>Loading AI companion...</div>;

  const save = async () => {
    setSaving(true);
    setMsg(null);
    const res = await api.put(
      '/admin/settings/ai-chat',
      {
        enabled: cfg.enabled,
        provider: cfg.provider,
        geminiModel: cfg.geminiModel,
        openaiModel: cfg.openaiModel,
        geminiApiKey: keys.geminiApiKey,
        openaiApiKey: keys.openaiApiKey,
      },
      { timeoutMs: 60000 }
    );
    setSaving(false);
    if (res.success) {
      setCfg(res.data.config);
      setKeys({ geminiApiKey: '', openaiApiKey: '' });
      setMsg({ ok: true, text: 'Saved and checked. The Pathway Companion chat now uses this key.' });
    } else setMsg({ ok: false, text: res.error || 'Save failed.' });
  };

  const test = async () => {
    setTesting(true);
    setMsg(null);
    const res = await api.post('/admin/settings/ai-chat/test', { message: 'Hi! How are you?' }, { timeoutMs: 60000 });
    setTesting(false);
    if (res.success) setMsg({ ok: true, text: `Works (${res.data.model}). Reply: ${res.data.reply}` });
    else setMsg({ ok: false, text: res.error || 'Test failed.' });
  };

  const sourceText =
    cfg.activeSource === 'admin_panel'
      ? `AI chat is ON (${cfg.activeProvider === 'openai' ? 'OpenAI' : 'Gemini'} key from this page).`
      : cfg.activeSource === 'env'
        ? `AI chat is using the key from Railway variables (${cfg.activeProvider === 'openai' ? 'OpenAI' : 'Gemini'}). Save a key here to replace it.`
        : 'AI chat is OFF. Add an API key below.';

  const isGemini = cfg.provider !== 'openai';

  return (
    <div className={cardCls}>
      <div className="flex items-center gap-2">
        <Bot className="w-5 h-5 text-blue-600" />
        <h2 className="text-lg font-bold">AI Companion (chat)</h2>
      </div>
      <div
        className={`p-3 rounded-xl text-xs font-semibold ${
          cfg.activeSource === 'none' ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-800'
        }`}
      >
        {sourceText}
      </div>
      <p className="text-xs text-slate-500">
        Recommended: Google Gemini (free). Open aistudio.google.com/apikey, sign in with a Google account, click "Create API key",
        copy it and paste it here. The key is tested before saving. OpenAI works too but its API is paid (platform.openai.com/api-keys).
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={labelCls}>Provider</label>
          <select
            disabled={!canWrite}
            value={cfg.provider}
            onChange={(e) => setCfg({ ...cfg, provider: e.target.value })}
            className={inputCls}
          >
            <option value="gemini">Google Gemini (free tier)</option>
            <option value="openai">OpenAI (paid)</option>
          </select>
        </div>
        {isGemini ? (
          <div>
            <label className={labelCls}>Model (optional)</label>
            <input
              disabled={!canWrite}
              value={cfg.geminiModel}
              placeholder={cfg.defaultGeminiModel}
              onChange={(e) => setCfg({ ...cfg, geminiModel: e.target.value })}
              className={inputCls}
            />
          </div>
        ) : (
          <div>
            <label className={labelCls}>Model (optional)</label>
            <input
              disabled={!canWrite}
              value={cfg.openaiModel}
              placeholder={cfg.defaultOpenaiModel}
              onChange={(e) => setCfg({ ...cfg, openaiModel: e.target.value })}
              className={inputCls}
            />
          </div>
        )}
      </div>
      {isGemini ? (
        <SecretInput
          label="Gemini API key"
          isSet={cfg.geminiApiKeySet}
          preview={cfg.geminiApiKeyPreview}
          value={keys.geminiApiKey}
          disabled={!canWrite}
          onChange={(v) => setKeys({ ...keys, geminiApiKey: v })}
        />
      ) : (
        <SecretInput
          label="OpenAI API key"
          isSet={cfg.openaiApiKeySet}
          preview={cfg.openaiApiKeyPreview}
          value={keys.openaiApiKey}
          disabled={!canWrite}
          onChange={(v) => setKeys({ ...keys, openaiApiKey: v })}
        />
      )}
      <label className="flex items-center gap-2 text-xs font-semibold">
        <input type="checkbox" disabled={!canWrite} checked={cfg.enabled} onChange={(e) => setCfg({ ...cfg, enabled: e.target.checked })} />
        Use these settings
      </label>
      <Notice msg={msg} />
      {canWrite && (
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={saving} onClick={save} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold">
            {saving ? 'Checking key...' : 'Save AI settings'}
          </button>
          <button
            type="button"
            disabled={testing}
            onClick={test}
            className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold"
          >
            {testing ? 'Testing...' : 'Send a test message'}
          </button>
        </div>
      )}
    </div>
  );
};

export const AdminGateways: React.FC = () => {
  const { currentUser } = useAuth();
  const canWrite = currentUser?.adminSubrole === 'super_admin' || !currentUser?.adminSubrole;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Gateways</h1>
        <p className="text-sm text-slate-500 mt-1">
          Payment, SMS, image storage and AI chat settings. Secret keys are encrypted and never shown again after saving.
          {!canWrite && ' Only the Super Admin can change these.'}
        </p>
      </div>
      <PaymentGatewayCard canWrite={canWrite} />
      <SmsGatewayCard canWrite={canWrite} />
      <StorageCard canWrite={canWrite} />
      <AiChatCard canWrite={canWrite} />
    </div>
  );
};
