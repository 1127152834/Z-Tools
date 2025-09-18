'use client';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PaymentMethodSelector } from './payment-method-selector';

interface PaymentButtonProps {
  planId: string;
  priceId: string;
  amount: number;
  currency: string;
  onPayment?: (paymentMethod: string) => Promise<void>;
  disabled?: boolean;
  className?: string;
  children?: React.ReactNode;
}

export function PaymentButton({
  planId,
  priceId,
  amount,
  currency,
  onPayment,
  disabled,
  className,
  children,
}: PaymentButtonProps) {
  const t = useTranslations('PricingPage.CheckoutButton');
  const [selectedMethod, setSelectedMethod] = useState<string>('alipay');
  const [isLoading, setIsLoading] = useState(false);

  const handlePayment = async () => {
    if (!selectedMethod || !onPayment) return;

    setIsLoading(true);
    try {
      await onPayment(selectedMethod);
    } catch (error) {
      console.error('Payment failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatPrice = (amount: number, currency: string) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className={cn('space-y-4', className)}>
      <PaymentMethodSelector
        value={selectedMethod}
        onChange={setSelectedMethod}
      />

      <div className="rounded-lg border bg-gray-50 p-3 dark:bg-gray-800">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600 dark:text-gray-400">支付</span>
          <span className="font-semibold">{formatPrice(amount, currency)}</span>
        </div>
      </div>

      <Button
        onClick={handlePayment}
        disabled={disabled || isLoading || !selectedMethod}
        className="w-full"
        size="lg"
      >
        {isLoading ? (
          <>
            <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            处理中
          </>
        ) : (
          children || `支付 ${formatPrice(amount, currency)}`
        )}
      </Button>
    </div>
  );
}
