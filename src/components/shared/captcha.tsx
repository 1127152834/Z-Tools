'use client';

import CustomCaptcha from '@/components/captcha/custom-captcha';
import { FormMessage } from '@/components/ui/form';
import { websiteConfig } from '@/config/website';
import { forwardRef } from 'react';

type Props = {
  onVerify: (
    isValid: boolean,
    captchaData?: { captchaId: string; answer: string }
  ) => void;
  validationError?: string;
  disabled?: boolean;
  type?: 'math' | 'text';
};

/**
 * Captcha component - uses custom captcha system
 */
export const Captcha = forwardRef<any, Props>(
  ({ validationError, onVerify, disabled, type = 'math' }, ref) => {
    const customCaptchaEnabled = websiteConfig.features.enableCustomCaptcha;

    if (!customCaptchaEnabled) {
      return null;
    }

    return (
      <div>
        <CustomCaptcha onVerify={onVerify} disabled={disabled} type={type} />
        {validationError && (
          <FormMessage className="text-red-500 mt-2">
            {validationError}
          </FormMessage>
        )}
      </div>
    );
  }
);

Captcha.displayName = 'Captcha';
