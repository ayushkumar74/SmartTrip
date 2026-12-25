import api from './api';

/**
 * Payment Instruments Configuration
 * Supported instruments are configuration-driven so UI availability reflects active
 * merchant gateway capabilities without claiming unactivated instruments are live.
 * Note: UPI Collect VPAs are never pre-populated with fabricated identities.
 */
export const PAYMENT_INSTRUMENTS_CONFIG = {
  upiApps: [
    { id: 'Google Pay', code: 'GPAY', samplePlaceholder: 'name@okaxis', supported: true },
    { id: 'PhonePe', code: 'PHONEPE', samplePlaceholder: 'name@ybl', supported: true },
    { id: 'Paytm', code: 'PAYTM', samplePlaceholder: 'name@paytm', supported: true },
    { id: 'BHIM', code: 'BHIM', samplePlaceholder: 'name@upi', supported: true },
  ],
  banks: [
    { id: 'HDFC', name: 'HDFC Bank', code: 'HDFC', popular: true, supported: true },
    { id: 'ICIC', name: 'ICICI Bank', code: 'ICICI', popular: true, supported: true },
    { id: 'SBIN', name: 'State Bank of India', code: 'SBI', popular: true, supported: true },
    { id: 'UTIB', name: 'Axis Bank', code: 'AXIS', popular: true, supported: true },
    { id: 'KKBK', name: 'Kotak Mahindra Bank', code: 'KOTAK', popular: false, supported: true },
    { id: 'PUNB', name: 'Punjab National Bank', code: 'PNB', popular: false, supported: true },
    { id: 'BARB', name: 'Bank of Baroda', code: 'BOB', popular: false, supported: true },
    { id: 'CNRB', name: 'Canara Bank', code: 'CANARA', popular: false, supported: true },
    { id: 'UBIN', name: 'Union Bank of India', code: 'UNION', popular: false, supported: true },
    { id: 'IDFB', name: 'IDFC FIRST Bank', code: 'IDFC', popular: false, supported: true },
    { id: 'INDB', name: 'IndusInd Bank', code: 'INDUSIND', popular: false, supported: true },
    { id: 'YESB', name: 'Yes Bank', code: 'YES', popular: false, supported: true },
  ],
  wallets: [
    { id: 'Amazon Pay', code: 'AMAZONPAY', description: 'Pay with Amazon Pay balance', supported: true },
    { id: 'Paytm Wallet', code: 'PAYTM_WALLET', description: 'Pay via Paytm Wallet', supported: true },
    { id: 'PhonePe Wallet', code: 'PHONEPE_WALLET', description: 'Pay via PhonePe Wallet', supported: true },
    { id: 'MobiKwik', code: 'MOBIKWIK', description: 'MobiKwik Wallet balance', supported: true },
    { id: 'Freecharge', code: 'FREECHARGE', description: 'Freecharge digital wallet', supported: true },
    { id: 'Airtel Money', code: 'AIRTELMONEY', description: 'Airtel Payments Bank & wallet', supported: true },
  ],
  payLaterProviders: [
    { id: 'Simpl', code: 'SIMPL', badgeText: 'Simpl', accent: '#00d09c', description: 'Pay in 15 days', supported: true },
    { id: 'LazyPay', code: 'LAZYPAY', badgeText: 'LazyPay', accent: '#7c3aed', description: 'One-tap Pay Later', supported: true },
    { id: 'Amazon Pay Later', code: 'AMAZON_BNPL', badgeText: 'Amazon Pay', assetKey: 'Amazon Pay', description: 'Instant BNPL limit', supported: true },
    { id: 'ICICI PayLater', code: 'ICICI_BNPL', badgeText: 'ICICI', bankKey: 'ICICI', description: 'Bank-linked Pay Later', supported: true },
  ],
};

export function detectCardNetwork(rawDigits) {
  const digits = String(rawDigits || '').replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('4')) return { id: 'VISA', name: 'Visa', cvvLength: 3 };
  if (/^(5[1-5]|2[2-7])/.test(digits)) return { id: 'MASTERCARD', name: 'Mastercard', cvvLength: 3 };
  if (/^3[47]/.test(digits)) return { id: 'AMEX', name: 'American Express', cvvLength: 4 };
  if (/^(60|65|81|82|508)/.test(digits)) return { id: 'RUPAY', name: 'RuPay', cvvLength: 3 };
  return { id: 'CARD', name: 'Card', cvvLength: 3 };
}

export function passesLuhnCheck(rawDigits) {
  const digits = String(rawDigits || '').replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

/**
 * Payment Adapter isolating Razorpay Standard Checkout & sandbox simulation
 * behind clean backend order creation / verification contracts.
 */
export const paymentAdapter = {
  getConfig: async () => {
    const response = await api.get('/payments/mode');
    return response.data;
  },

  createOrder: async (bookingId) => {
    const response = await api.post('/payments/initiate', { bookingId });
    return response.data;
  },

  verifyPayment: async (bookingId, verificationPayload) => {
    const response = await api.post('/payments/verify', { bookingId, ...verificationPayload });
    return response.data;
  },

  recordPaymentFailure: async (bookingId) => {
    const response = await api.post('/payments/fail', { bookingId });
    return response.data;
  },

  getPaymentStatus: async (bookingId) => {
    const response = await api.get(`/payments/${bookingId}`);
    return response.data;
  },

  openRazorpayStandardCheckout: async (bookingId, paymentInitData, checkoutMeta = {}) => {
    if (!window.Razorpay) {
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.onload = resolve;
        script.onerror = () => reject(new Error('Unable to load Razorpay Checkout'));
        document.body.appendChild(script);
      });
    }

    return new Promise((resolve, reject) => {
      let settled = false;
      const finishResolve = (val) => {
        if (settled) return;
        settled = true;
        resolve(val);
      };
      const finishReject = (err) => {
        if (settled) return;
        settled = true;
        reject(err);
      };

      const prefill = {};
      if (checkoutMeta?.prefill?.name) prefill.name = checkoutMeta.prefill.name;
      if (checkoutMeta?.prefill?.email) prefill.email = checkoutMeta.prefill.email;
      if (checkoutMeta?.prefill?.contact) prefill.contact = checkoutMeta.prefill.contact;

      const checkout = new window.Razorpay({
        key: paymentInitData.razorpayKeyId,
        amount: paymentInitData.amount,
        currency: paymentInitData.currency,
        order_id: paymentInitData.razorpayOrderId,
        name: 'SmartTrip',
        description: checkoutMeta?.description || 'SmartTrip Booking Payment',
        prefill,
        notes: {
          bookingId: String(bookingId),
        },
        handler: async (response) => {
          try {
            const verified = await paymentAdapter.verifyPayment(bookingId, {
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            finishResolve(verified);
          } catch (error) {
            finishReject(error);
          }
        },
        modal: {
          ondismiss: () => finishReject(new Error('Payment checkout was cancelled')),
        },
      });

      checkout.on('payment.failed', async (failEvent) => {
        try {
          await paymentAdapter.recordPaymentFailure(bookingId);
        } finally {
          const reason = failEvent?.error?.description || 'Payment failed. You can retry from this booking.';
          finishReject(new Error(reason));
        }
      });

      checkout.open();
    });
  },

  executeBookingPayment: async (bookingId, instrumentMeta = {}) => {
    const initiated = await paymentAdapter.createOrder(bookingId);
    const paymentData = initiated?.data;

    if (paymentData?.mode === 'MOCK') {
      return paymentAdapter.verifyPayment(bookingId, {
        devBypass: true,
        demoPaymentMethod: instrumentMeta.method,
      });
    }

    if (
      paymentData?.mode !== 'RAZORPAY' ||
      !paymentData?.razorpayOrderId ||
      !paymentData?.razorpayKeyId
    ) {
      throw new Error(paymentData?.message || 'Razorpay payment checkout is not configured or unavailable');
    }

    return paymentAdapter.openRazorpayStandardCheckout(bookingId, paymentData, instrumentMeta);
  },
};
