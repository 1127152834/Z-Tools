'use server';

import { validateCaptchaToken } from '@/lib/captcha';
import { actionClient } from '@/lib/safe-action';
import { z } from 'zod';

// Custom captcha validation schema
const captchaSchema = z.object({
  captchaToken: z
    .object({
      captchaId: z.string(),
      answer: z.string(),
    })
    .optional(),
});

// Create a safe action for captcha validation
export const validateCaptchaAction = actionClient
  .schema(captchaSchema)
  .action(async ({ parsedInput }) => {
    const { captchaToken } = parsedInput;

    // Check if captchaToken is provided and has required fields
    if (!captchaToken || !captchaToken.captchaId || !captchaToken.answer) {
      return {
        success: false,
        valid: false,
        error: 'Invalid captcha data format',
      };
    }

    try {
      const isValid = await validateCaptchaToken(captchaToken);

      return {
        success: true,
        valid: isValid,
      };
    } catch (error) {
      console.error('Captcha validation error:', error);
      return {
        success: false,
        valid: false,
        error: error instanceof Error ? error.message : 'Something went wrong',
      };
    }
  });
