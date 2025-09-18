import { websiteConfig } from '@/config/website';
import { Analytics as VercelAnalytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { BaiduAnalytics } from './baidu-analytics';
import { LA51Analytics } from './la51-analytics';
import { UmengAnalytics } from './umeng-analytics';

/**
 * Analytics Components all in one
 *
 * 1. all the analytics components only work in production
 * 2. only work if the environment variable for the analytics is set
 *
 * 支持的分析工具:
 * - 国内: 百度统计、友盟统计、51LA统计
 * - Vercel: Vercel Analytics (可选)
 *
 * docs:
 * https://mksaas.com/docs/analytics
 */
export function Analytics() {
  if (process.env.NODE_ENV !== 'production') {
    return null;
  }

  return (
    <>
      {/* 国内分析服务 (Domestic Analytics) */}
      {/* 百度统计 */}
      <BaiduAnalytics />

      {/* 友盟统计 */}
      <UmengAnalytics />

      {/* 51LA统计 */}
      <LA51Analytics />

      {/* Vercel 服务 (可选保留用于性能监控) */}
      {/* vercel analytics */}
      {/* https://vercel.com/docs/analytics/quickstart */}
      {websiteConfig.analytics.enableVercelAnalytics && <VercelAnalytics />}

      {/* speed insights */}
      {/* https://vercel.com/docs/speed-insights/quickstart */}
      {websiteConfig.analytics.enableSpeedInsights && <SpeedInsights />}
    </>
  );
}
