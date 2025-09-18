'use client';

import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { AlipayIcon, WechatPayIcon } from './payment-icons';

interface PaymentMethodSelectorProps {
  value?: string;
  onChange?: (method: string) => void;
  className?: string;
}

export function PaymentMethodSelector({
  value,
  onChange,
  className,
}: PaymentMethodSelectorProps) {
  const paymentMethods = [
    {
      id: 'alipay',
      name: '支付宝支付',
      icon: <AlipayIcon className="w-6 h-6" />,
      color: 'text-blue-600',
      bgColor:
        'bg-blue-50 hover:bg-blue-100 dark:bg-blue-950 dark:hover:bg-blue-900',
    },
    {
      id: 'wechat',
      name: '微信支付',
      icon: <WechatPayIcon className="w-6 h-6" />,
      color: 'text-green-600',
      bgColor:
        'bg-green-50 hover:bg-green-100 dark:bg-green-950 dark:hover:bg-green-900',
    },
  ];

  return (
    <div className={cn('space-y-3', className)}>
      <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
        选择支付方式
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {paymentMethods.map((method) => (
          <button
            key={method.id}
            type="button"
            onClick={() => onChange?.(method.id)}
            className={cn(
              'flex items-center justify-center gap-3 rounded-lg border-2 px-4 py-3 text-sm font-medium transition-all',
              value === method.id
                ? 'border-primary bg-primary/5 text-primary'
                : 'border-gray-200 hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-600',
              method.bgColor
            )}
          >
            <span className={method.color}>{method.icon}</span>
            <span>{method.name}</span>
            {value === method.id && (
              <div className="ml-auto h-2 w-2 rounded-full bg-primary" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
