import { api } from './api';

export interface PaymentRecord {
  id: string;
  dbId?: number;
  userId: string;
  type: 'subscription' | 'consultation';
  title: string;
  titleBn: string;
  amountBDT: number;
  method: 'bkash' | 'nagad' | 'card' | 'cash' | 'other';
  gatewayMode?: 'manual' | 'api';
  payerNumber?: string | null;
  // completed = verified/paid, pending = waiting for admin check, failed = rejected or cancelled
  status: 'completed' | 'pending' | 'failed' | 'refunded';
  adminNote?: string | null;
  appointmentId?: string | null;
  date: string;
  referenceId: string;
}

export interface PublicPaymentMethod {
  id: 'bkash' | 'nagad' | 'cash';
  displayName: string;
  mode: 'manual' | 'api';
  accountType: 'personal' | 'agent' | 'merchant' | null;
  merchantNumber: string;
  instructionsEn: string;
  instructionsBn: string;
}

export interface SubscriptionPlan {
  id: string;
  months: number;
  priceBdt: number;
  labelEn: string;
  labelBn: string;
  badge?: string;
}

export interface PublicPaymentConfig {
  currency: 'BDT';
  methods: PublicPaymentMethod[];
  subscriptionPlans: SubscriptionPlan[];
}

const PAYMENTS_CACHE_KEY = 'pathway_payment_records';

/** Payments always come from the server. The old browser-only demo records are removed. */
export async function fetchPaymentsFromBackend(): Promise<PaymentRecord[]> {
  localStorage.removeItem(PAYMENTS_CACHE_KEY);
  const res = await api.get('/payments/my');
  if (res.success && Array.isArray(res.data?.payments)) {
    return res.data.payments as PaymentRecord[];
  }
  return [];
}

export async function fetchPaymentConfig(): Promise<PublicPaymentConfig | null> {
  const res = await api.get('/payments/config');
  if (res.success && res.data) {
    return {
      currency: 'BDT',
      methods: res.data.methods || [],
      subscriptionPlans: res.data.subscriptionPlans || [],
    };
  }
  return null;
}

export interface PaymentTarget {
  purpose: 'consultation' | 'subscription';
  appointmentId?: string;
  planId?: string;
}

export async function submitManualPayment(
  target: PaymentTarget,
  method: 'bkash' | 'nagad' | 'cash',
  transactionId?: string,
  payerNumber?: string
) {
  return api.post('/payments', { ...target, paymentMethod: method, transactionId, payerNumber });
}

export async function startBkashCheckout(target: PaymentTarget) {
  return api.post<{ bkashURL: string }>('/payments/bkash/create', target);
}

// Download receipt printable summary
export function downloadReceipt(payment: PaymentRecord) {
  const receiptHtml = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Pathway Receipt - ${payment.referenceId}</title>
        <style>
          body { font-family: sans-serif; padding: 2.5rem; max-width: 600px; margin: 0 auto; color: #2d3748; border: 1px solid #e2e8f0; border-radius: 8px; }
          .header { border-bottom: 2px solid #1d4ed8; padding-bottom: 1rem; margin-bottom: 1.5rem; }
          .logo { font-size: 24px; font-weight: bold; color: #1d4ed8; }
          .badge { display: inline-block; padding: 3px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; background: #dbeafe; color: #1e40af; }
          .table { width: 100%; border-collapse: collapse; margin: 1.5rem 0; }
          .table td { padding: 8px 0; border-bottom: 1px solid #edf2f7; }
          .total { font-size: 18px; font-weight: bold; color: #1a202c; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="logo">Pathway</div>
          <p style="margin: 4px 0; font-size: 13px; color: #718096;">Digital Payment Receipt &bull; Tax Inclusive</p>
        </div>
        <p><span class="badge">Status: ${payment.status.toUpperCase()}</span> &bull; <strong>Ref:</strong> ${payment.referenceId}</p>
        <table class="table">
          <tr><td><strong>Date:</strong></td><td style="text-align: right;">${payment.date}</td></tr>
          <tr><td><strong>Description:</strong></td><td style="text-align: right;">${payment.title}</td></tr>
          <tr><td><strong>Payment Method:</strong></td><td style="text-align: right;">${payment.method.toUpperCase()}</td></tr>
          <tr class="total"><td>Total Paid:</td><td style="text-align: right;">BDT ${payment.amountBDT.toLocaleString()}</td></tr>
        </table>
        <p style="font-size: 11px; color: #a0aec0; margin-top: 2rem;">Pathway &bull; Dhaka, Bangladesh &bull; info@pathway.support</p>
      </body>
    </html>
  `;

  const blob = new Blob([receiptHtml], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank');
  if (!win) {
    const a = document.createElement('a');
    a.href = url;
    a.download = `pathway-receipt-${payment.referenceId}.html`;
    a.click();
  }
}
