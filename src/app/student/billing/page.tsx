'use client';

import { useState, useEffect } from 'react';

interface BillingData {
  totalCredits: number;
  totalTuition: number;
  totalPaid: number;
  balance: number;
  costPerCredit: number;
}

export default function StudentBillingPage() {
  const [billing, setBilling] = useState<BillingData | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Payment Form State
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  const fetchBillingData = async () => {
    try {
      const res = await fetch('/api/student/billing');
      if (res.ok) {
        setBilling(await res.json());
      }
    } catch (error) {
      console.error('Failed to fetch billing data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBillingData();
  }, []);

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountToPay = Number(paymentAmount);

    if (amountToPay <= 0 || (billing && amountToPay > billing.balance)) {
      setMessage({ text: 'Please enter a valid amount up to your current balance.', type: 'error' });
      return;
    }

    setIsProcessing(true);
    setMessage({ text: 'Processing secure transaction...', type: 'info' });

    try {
      const res = await fetch('/api/student/billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: amountToPay }),
      });

      const data = await res.json();

      if (res.ok) {
        setMessage({ text: 'Payment successful! Receipt sent to email.', type: 'success' });
        setPaymentAmount('');
        fetchBillingData(); // Refresh the balance automatically!
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      setMessage({ text: error.message, type: 'error' });
    } finally {
      setIsProcessing(false);
    }
  };

  // Helper to format currency
  const formatMoney = (amount: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
  };

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Financial Account</h1>
        <p className="text-gray-600">Manage your university tuition, view fee breakdowns, and make payments.</p>
      </div>

      {loading ? (
        <div className="py-12 text-center text-gray-500 animate-pulse font-medium">Loading financial records...</div>
      ) : billing ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Invoice Breakdown */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-gray-800">Fall 2026 Invoice</h2>
                {billing.balance <= 0 ? (
                  <span className="bg-green-100 text-green-800 text-sm font-bold px-3 py-1 rounded-full border border-green-200">Paid in Full</span>
                ) : (
                  <span className="bg-orange-100 text-orange-800 text-sm font-bold px-3 py-1 rounded-full border border-orange-200">Payment Due</span>
                )}
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center py-3 border-b border-gray-100">
                  <div>
                    <p className="font-medium text-gray-800">Total Enrolled Credits</p>
                    <p className="text-sm text-gray-500">{billing.totalCredits} Credits @ {formatMoney(billing.costPerCredit)}/ea</p>
                  </div>
                  <p className="font-bold text-gray-800">{formatMoney(billing.totalTuition)}</p>
                </div>

                <div className="flex justify-between items-center py-3 border-b border-gray-100 text-green-700">
                  <p className="font-medium">Payments Applied</p>
                  <p className="font-bold">-{formatMoney(billing.totalPaid)}</p>
                </div>

                <div className="flex justify-between items-center pt-4">
                  <p className="text-xl font-bold text-gray-800">Outstanding Balance</p>
                  <p className={`text-3xl font-extrabold ${billing.balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {formatMoney(billing.balance)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Payment Gateway Simulator */}
          <div className="lg:col-span-1">
            <div className="bg-emerald-900 text-white p-6 rounded-lg shadow-md border border-emerald-800">
              <h2 className="text-xl font-bold mb-4">Make a Payment</h2>
              
              {message.text && (
                <div className={`p-3 rounded mb-4 text-sm font-medium ${message.type === 'error' ? 'bg-red-500 text-white' : message.type === 'success' ? 'bg-green-500 text-white' : 'bg-emerald-700 text-white'}`}>
                  {message.text}
                </div>
              )}

              {billing.balance <= 0 ? (
                <div className="text-center py-6 bg-emerald-800 rounded">
                  <p className="font-medium text-emerald-100">Your account is fully settled.</p>
                  <p className="text-2xl mt-2">🎉</p>
                </div>
              ) : (
                <form onSubmit={handlePayment} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-emerald-100 mb-1">Payment Amount ($)</label>
                    <input 
                      type="number" 
                      max={billing.balance}
                      step="0.01"
                      required
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(e.target.value)}
                      placeholder={`e.g., ${billing.balance}`}
                      className="w-full p-3 rounded text-gray-900 font-bold focus:ring-2 focus:ring-emerald-400 outline-none"
                    />
                  </div>

                  {/* Fake Credit Card Inputs for visual realism */}
                  <div className="pt-2">
                    <label className="block text-sm font-medium text-emerald-100 mb-1">Card Number</label>
                    <input type="text" placeholder="•••• •••• •••• ••••" className="w-full p-2 rounded text-gray-900 text-sm bg-emerald-50 border-none opacity-80" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-emerald-100 mb-1">Expiry</label>
                      <input type="text" placeholder="MM/YY" className="w-full p-2 rounded text-gray-900 text-sm bg-emerald-50 border-none opacity-80" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-emerald-100 mb-1">CVC</label>
                      <input type="text" placeholder="•••" className="w-full p-2 rounded text-gray-900 text-sm bg-emerald-50 border-none opacity-80" />
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    disabled={isProcessing}
                    className="w-full mt-6 bg-emerald-500 hover:bg-emerald-400 text-white font-bold py-3 px-4 rounded transition shadow-md disabled:opacity-50"
                  >
                    {isProcessing ? 'Processing...' : `Pay ${paymentAmount ? formatMoney(Number(paymentAmount)) : ''}`}
                  </button>
                </form>
              )}
            </div>
            
            <div className="mt-4 text-center">
              <p className="text-xs text-gray-400">🔒 256-bit Secure SSL Connection</p>
            </div>
          </div>

        </div>
      ) : null}
    </div>
  );
}