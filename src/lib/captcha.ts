import { websiteConfig } from '@/config/website';

interface CustomCaptchaVerifyData {
  captchaId: string;
  answer: string;
}

/**
 * Validate custom captcha
 */
export async function validateCaptchaToken(
  data: CustomCaptchaVerifyData
): Promise<boolean> {
  const customCaptchaEnabled = websiteConfig.features.enableCustomCaptcha;

  if (!customCaptchaEnabled) {
    console.log('validateCaptchaToken, custom captcha is disabled');
    return false;
  }

  try {
    // 在客户端环境使用相对路径，在服务端环境使用完整URL
    const isServer = typeof window === 'undefined';
    const apiUrl = isServer
      ? `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3003'}/api/captcha`
      : '/api/captcha';

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    const result = await response.json();
    return result.success;
  } catch (error) {
    console.error('validateCaptchaToken error:', error);
    return false;
  }
}
