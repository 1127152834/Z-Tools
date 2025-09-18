'use client';

import { DividerWithText } from '@/components/auth/divider-with-text';
import { QQIcon } from '@/components/icons/qq';
import { WechatIcon } from '@/components/icons/wechat';
import { WeiboIcon } from '@/components/icons/weibo';
import { Button } from '@/components/ui/button';
import { websiteConfig } from '@/config/website';
import { authClient } from '@/lib/auth-client';
import { getUrlWithLocaleInCallbackUrl } from '@/lib/urls/urls';
import { DEFAULT_LOGIN_REDIRECT, Routes } from '@/routes';
import { Loader2Icon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

interface SocialLoginButtonProps {
  callbackUrl?: string;
  showDivider?: boolean;
}

/**
 * social login buttons
 */
export const SocialLoginButton = ({
  callbackUrl: propCallbackUrl,
  showDivider = true,
}: SocialLoginButtonProps) => {
  if (
    !websiteConfig.auth.enableWechatLogin &&
    !websiteConfig.auth.enableWeiboLogin &&
    !websiteConfig.auth.enableQQLogin
  ) {
    return null;
  }

  const t = useTranslations('AuthPage.login');
  const searchParams = useSearchParams();
  const paramCallbackUrl = searchParams.get('callbackUrl');
  // Use prop callback URL or param callback URL if provided, otherwise use the default login redirect
  const locale = useLocale();
  const defaultCallbackUrl = getUrlWithLocaleInCallbackUrl(
    DEFAULT_LOGIN_REDIRECT,
    locale
  );
  const callbackUrl = propCallbackUrl || paramCallbackUrl || defaultCallbackUrl;
  const [isLoading, setIsLoading] = useState<'wechat' | 'weibo' | 'qq' | null>(
    null
  );
  console.log('social login button, callbackUrl', callbackUrl);

  const onClick = async (provider: 'wechat' | 'weibo' | 'qq') => {
    try {
      setIsLoading(provider);

      // 对于Generic OAuth providers，我们需要直接跳转到对应的登录URL
      // Better Auth Generic OAuth 插件会创建 /auth/sign-in/{providerId} 端点
      const loginUrl = new URL(
        `/api/auth/sign-in/${provider}`,
        window.location.origin
      );

      // 添加回调URL参数
      if (callbackUrl) {
        loginUrl.searchParams.set('callbackURL', callbackUrl);
      }

      // 添加错误回调URL
      loginUrl.searchParams.set('errorCallbackURL', Routes.AuthError);

      // 直接跳转到OAuth登录页面
      window.location.href = loginUrl.toString();
    } catch (error) {
      console.error('Generic OAuth login error:', error);
      setIsLoading(null);
    }
  };

  return (
    <div className="w-full flex flex-col gap-4">
      {showDivider && <DividerWithText text={t('or')} />}
      {websiteConfig.auth.enableWechatLogin && (
        <Button
          size="lg"
          className="w-full cursor-pointer"
          variant="outline"
          onClick={() => onClick('wechat')}
          disabled={isLoading === 'wechat'}
        >
          {isLoading === 'wechat' ? (
            <Loader2Icon className="mr-2 size-4 animate-spin" />
          ) : (
            <WechatIcon className="size-4 mr-2" />
          )}
          <span>{t('signInWithWechat')}</span>
        </Button>
      )}
      {websiteConfig.auth.enableWeiboLogin && (
        <Button
          size="lg"
          className="w-full cursor-pointer"
          variant="outline"
          onClick={() => onClick('weibo')}
          disabled={isLoading === 'weibo'}
        >
          {isLoading === 'weibo' ? (
            <Loader2Icon className="mr-2 size-4 animate-spin" />
          ) : (
            <WeiboIcon className="size-4 mr-2" />
          )}
          <span>{t('signInWithWeibo')}</span>
        </Button>
      )}
      {websiteConfig.auth.enableQQLogin && (
        <Button
          size="lg"
          className="w-full cursor-pointer"
          variant="outline"
          onClick={() => onClick('qq')}
          disabled={isLoading === 'qq'}
        >
          {isLoading === 'qq' ? (
            <Loader2Icon className="mr-2 size-4 animate-spin" />
          ) : (
            <QQIcon className="size-4 mr-2" />
          )}
          <span>{t('signInWithQQ')}</span>
        </Button>
      )}
    </div>
  );
};
