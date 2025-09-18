import { PaymentTypes, PlanIntervals } from '@/payment/types';
import type { WebsiteConfig } from '@/types';

/**
 * website config, without translations
 *
 * docs:
 * https://z-tools.com/docs/config/website
 */
export const websiteConfig: WebsiteConfig = {
  ui: {
    theme: {
      defaultTheme: 'default',
      enableSwitch: true,
    },
    mode: {
      defaultMode: 'dark',
      enableSwitch: true,
    },
  },
  metadata: {
    images: {
      ogImage: '/og.png',
      logoLight: '/logo.png',
      logoDark: '/logo-dark.png',
    },
    social: {
      github: 'https://github.com/Z-Tools',
      twitter: 'https://z-tools.com/twitter',
      blueSky: 'https://z-tools.com/bsky',
      discord: 'https://z-tools.com/discord',
      mastodon: 'https://z-tools.com/mastodon',
      linkedin: 'https://z-tools.com/linkedin',
      youtube: 'https://z-tools.com/youtube',
    },
  },
  features: {
    enableUpgradeCard: true,
    enableUpdateAvatar: true,
    enableDatafastRevenueTrack: false,
    enableCustomerSupportChat: true, // 启用自定义客服聊天系统
    enableCustomCaptcha: true, // 启用自定义验证码系统（免费）
  },
  routes: {
    defaultLoginRedirect: '/dashboard',
  },
  analytics: {
    enableVercelAnalytics: false,
    enableSpeedInsights: false,
  },
  auth: {
    enableWechatLogin: false, // 已禁用微信登录
    enableWeiboLogin: false, // 已禁用微博登录
    enableQQLogin: false, // 已禁用QQ登录
    enableCredentialLogin: true, // 启用邮箱密码登录
  },
  i18n: {
    defaultLocale: 'zh',
    locales: {
      en: {
        flag: '🇺🇸',
        name: 'English',
      },
      zh: {
        flag: '🇨🇳',
        name: '中文',
      },
    },
  },
  blog: {
    enable: true,
    paginationSize: 6,
    relatedPostsSize: 3,
  },
  docs: {
    enable: true,
  },
  mail: {
    provider: 'aliyun-directmail',
    fromEmail: 'Z-Tools <noreply@your-domain.com>',
    supportEmail: 'Z-Tools <support@your-domain.com>',
  },
  newsletter: {
    enable: true,
    provider: 'mail-newsletter',
    autoSubscribeAfterSignUp: true,
  },
  storage: {
    enable: true,
    provider: 's3',
  },
  payment: {
    provider: 'alipay', // 使用支付宝作为默认支付方式
  },
  price: {
    plans: {
      free: {
        id: 'free',
        prices: [],
        isFree: true,
        isLifetime: false,
        credits: {
          enable: true,
          amount: 50,
          expireDays: 30,
        },
      },
      pro: {
        id: 'pro',
        prices: [
          {
            type: PaymentTypes.SUBSCRIPTION,
            priceId:
              process.env.NEXT_PUBLIC_ALIPAY_PRICE_PRO_MONTHLY ||
              'alipay_pro_monthly',
            amount: 29,
            currency: 'CNY',
            interval: PlanIntervals.MONTH,
          },
          {
            type: PaymentTypes.SUBSCRIPTION,
            priceId:
              process.env.NEXT_PUBLIC_ALIPAY_PRICE_PRO_YEARLY ||
              'alipay_pro_yearly',
            amount: 299,
            currency: 'CNY',
            interval: PlanIntervals.YEAR,
          },
        ],
        isFree: false,
        isLifetime: false,
        popular: true,
        credits: {
          enable: true,
          amount: 1000,
          expireDays: 30,
        },
      },
      lifetime: {
        id: 'lifetime',
        prices: [
          {
            type: PaymentTypes.ONE_TIME,
            priceId:
              process.env.NEXT_PUBLIC_ALIPAY_PRICE_LIFETIME ||
              'alipay_lifetime',
            amount: 599,
            currency: 'CNY',
            allowPromotionCode: true,
          },
        ],
        isFree: false,
        isLifetime: true,
        credits: {
          enable: true,
          amount: 1000,
          expireDays: 30,
        },
      },
    },
  },
  credits: {
    enableCredits: process.env.NEXT_PUBLIC_DEMO_WEBSITE === 'true',
    enablePackagesForFreePlan: false,
    registerGiftCredits: {
      enable: true,
      amount: 50,
      expireDays: 30,
    },
    packages: {
      basic: {
        id: 'basic',
        popular: false,
        amount: 100,
        expireDays: 30,
        price: {
          priceId:
            process.env.NEXT_PUBLIC_ALIPAY_PRICE_CREDITS_BASIC ||
            'alipay_credits_basic',
          amount: 19,
          currency: 'CNY',
          allowPromotionCode: true,
        },
      },
      standard: {
        id: 'standard',
        popular: true,
        amount: 200,
        expireDays: 30,
        price: {
          priceId:
            process.env.NEXT_PUBLIC_ALIPAY_PRICE_CREDITS_STANDARD ||
            'alipay_credits_standard',
          amount: 29,
          currency: 'CNY',
          allowPromotionCode: true,
        },
      },
      premium: {
        id: 'premium',
        popular: false,
        amount: 500,
        expireDays: 30,
        price: {
          priceId:
            process.env.NEXT_PUBLIC_ALIPAY_PRICE_CREDITS_PREMIUM ||
            'alipay_credits_premium',
          amount: 59,
          currency: 'CNY',
          allowPromotionCode: true,
        },
      },
      enterprise: {
        id: 'enterprise',
        popular: false,
        amount: 1000,
        expireDays: 30,
        price: {
          priceId:
            process.env.NEXT_PUBLIC_ALIPAY_PRICE_CREDITS_ENTERPRISE ||
            'alipay_credits_enterprise',
          amount: 99,
          currency: 'CNY',
          allowPromotionCode: true,
        },
      },
    },
  },
};
