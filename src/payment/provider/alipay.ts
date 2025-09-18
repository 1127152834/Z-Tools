import { websiteConfig } from '@/config/website';
import {
  addCredits,
  addLifetimeMonthlyCredits,
  addSubscriptionCredits,
} from '@/credits/credits';
import { getCreditPackageById } from '@/credits/server';
import { CREDIT_TRANSACTION_TYPE } from '@/credits/types';
import { getDb } from '@/db';
import { payment, user } from '@/db/schema';
import { findPlanByPlanId, findPriceInPlan } from '@/lib/price-plan';
import { sendNotification } from '@/notification/notification';
import { AlipaySdk } from 'alipay-sdk';
import { desc, eq } from 'drizzle-orm';
// 使用 nanoid 替代 crypto.randomUUID 以解决构建兼容性问题
import { nanoid } from 'nanoid';
import type {
  CheckoutResult,
  CreateCheckoutParams,
  CreateCreditCheckoutParams,
  CreatePortalParams,
  PaymentProvider,
  PaymentStatus,
  PaymentType,
  PlanInterval,
  PortalResult,
  Subscription,
  getSubscriptionsParams,
} from '../types';
import { PaymentTypes, PlanIntervals } from '../types';

/**
 * 支付宝支付提供商实现
 *
 * 支持功能：
 * - 手机网站支付 (wap)
 * - 电脑网站支付 (page)
 * - 当面付扫码 (qr)
 * - 周期扣款订阅 (cycle)
 */
export class AlipayProvider implements PaymentProvider {
  private alipaySDK: AlipaySdk;

  constructor() {
    const appId = process.env.ALIPAY_APP_ID;
    const privateKey = process.env.ALIPAY_PRIVATE_KEY;
    const alipayPublicKey = process.env.ALIPAY_PUBLIC_KEY;

    if (!appId || !privateKey || !alipayPublicKey) {
      throw new Error('支付宝配置参数缺失，请检查环境变量');
    }

    this.alipaySDK = new AlipaySdk({
      appId,
      privateKey,
      alipayPublicKey,
      gateway:
        process.env.ALIPAY_GATEWAY || 'https://openapi.alipay.com/gateway.do',
      camelcase: true,
    });
  }

  /**
   * 创建支付会话
   */
  async createCheckout(params: CreateCheckoutParams): Promise<CheckoutResult> {
    const { planId, priceId, customerEmail, successUrl, cancelUrl, metadata } =
      params;

    try {
      const plan = findPlanByPlanId(planId);
      if (!plan) {
        throw new Error(`套餐 ${planId} 不存在`);
      }

      const price = findPriceInPlan(planId, priceId);
      if (!price) {
        throw new Error(`价格 ${priceId} 在套餐 ${planId} 中不存在`);
      }

      // 生成订单号
      const outTradeNo = `order_${Date.now()}_${nanoid(8)}`;

      // 准备支付参数
      const bizContent = {
        outTradeNo,
        totalAmount: price.amount,
        subject: plan.name || '套餐订阅',
        body: plan.description || '产品订阅服务',
        productCode: this.getProductCode(price.type),
        passbackParams: encodeURIComponent(
          JSON.stringify({
            ...metadata,
            planId,
            priceId,
            type: price.type,
          })
        ),
      };

      // 添加订阅相关参数
      if (price.type === PaymentTypes.SUBSCRIPTION) {
        // 支付宝周期扣款
        const cycleResult = await this.createCyclePayment(
          bizContent,
          price,
          successUrl,
          cancelUrl
        );
        return cycleResult;
      }
      // 一次性支付
      const paymentResult = await this.createOneTimePayment(
        bizContent,
        successUrl,
        cancelUrl
      );
      return paymentResult;
    } catch (error) {
      console.error('创建支付宝支付会话失败:', error);
      throw new Error('创建支付会话失败');
    }
  }

  /**
   * 创建积分购买支付会话
   */
  async createCreditCheckout(
    params: CreateCreditCheckoutParams
  ): Promise<CheckoutResult> {
    const {
      packageId,
      priceId,
      customerEmail,
      successUrl,
      cancelUrl,
      metadata,
    } = params;

    try {
      const creditPackage = getCreditPackageById(packageId);
      if (!creditPackage) {
        throw new Error(`积分包 ${packageId} 不存在`);
      }

      const outTradeNo = `credit_${Date.now()}_${nanoid(8)}`;

      const bizContent = {
        outTradeNo,
        totalAmount: creditPackage.price.amount,
        subject: `积分包 - ${creditPackage.amount}积分`,
        body: `购买 ${creditPackage.amount} 积分`,
        productCode: 'FAST_INSTANT_TRADE_PAY',
        passbackParams: encodeURIComponent(
          JSON.stringify({
            ...metadata,
            packageId,
            credits: creditPackage.amount,
            type: 'credit_purchase',
          })
        ),
      };

      return await this.createOneTimePayment(bizContent, successUrl, cancelUrl);
    } catch (error) {
      console.error('创建支付宝积分支付会话失败:', error);
      throw new Error('创建积分支付会话失败');
    }
  }

  /**
   * 创建客户门户 (支付宝没有对应功能，返回账单页面)
   */
  async createCustomerPortal(
    params: CreatePortalParams
  ): Promise<PortalResult> {
    // 支付宝没有类似传统支付平台的客户门户
    // 返回支付宝账单查询页面或自建的订阅管理页面
    return {
      url: params.returnUrl || '/dashboard/billing',
    };
  }

  /**
   * 获取用户订阅信息
   */
  async getSubscriptions(
    params: getSubscriptionsParams
  ): Promise<Subscription[]> {
    const { userId } = params;

    try {
      const db = await getDb();
      const subscriptions = await db
        .select()
        .from(payment)
        .where(eq(payment.userId, userId))
        .orderBy(desc(payment.createdAt));

      return subscriptions.map((subscription) => ({
        id: subscription.subscriptionId || subscription.id,
        customerId: subscription.customerId,
        priceId: subscription.priceId,
        status: subscription.status as PaymentStatus,
        type: subscription.type as PaymentType,
        interval: subscription.interval as PlanInterval,
        currentPeriodStart: subscription.periodStart || undefined,
        currentPeriodEnd: subscription.periodEnd || undefined,
        cancelAtPeriodEnd: subscription.cancelAtPeriodEnd || false,
        trialStartDate: subscription.trialStart || undefined,
        trialEndDate: subscription.trialEnd || undefined,
        createdAt: subscription.createdAt,
      }));
    } catch (error) {
      console.error('获取支付宝订阅信息失败:', error);
      return [];
    }
  }

  /**
   * 处理支付宝Webhook事件
   */
  async handleWebhookEvent(payload: string, signature: string): Promise<void> {
    try {
      // 验证支付宝通知签名
      const isValid = this.alipaySDK.checkNotifySign(payload);
      if (!isValid) {
        throw new Error('支付宝通知签名验证失败');
      }

      // 解析通知参数
      const params = new URLSearchParams(payload);
      const tradeStatus = params.get('trade_status');
      const outTradeNo = params.get('out_trade_no');
      const tradeNo = params.get('trade_no');
      const passbackParams = params.get('passback_params');

      console.log('收到支付宝通知:', { tradeStatus, outTradeNo, tradeNo });

      if (!passbackParams) {
        console.warn('支付宝通知缺少回传参数');
        return;
      }

      const metadata = JSON.parse(decodeURIComponent(passbackParams));

      switch (tradeStatus) {
        case 'TRADE_SUCCESS':
        case 'TRADE_FINISHED':
          if (metadata.type === 'credit_purchase') {
            await this.handleCreditPurchase(params, metadata);
          } else {
            await this.handlePaymentSuccess(params, metadata);
          }
          break;

        case 'TRADE_CLOSED':
          await this.handlePaymentClosed(params, metadata);
          break;

        default:
          console.log(`未处理的支付宝交易状态: ${tradeStatus}`);
      }
    } catch (error) {
      console.error('处理支付宝Webhook事件失败:', error);
      throw error;
    }
  }

  /**
   * 创建一次性支付
   */
  private async createOneTimePayment(
    bizContent: any,
    successUrl?: string,
    cancelUrl?: string
  ): Promise<CheckoutResult> {
    const params = {
      bizContent: bizContent,
      returnUrl: successUrl,
      notifyUrl: `${process.env.NEXT_PUBLIC_APP_URL || ''}/api/webhooks/alipay`,
    };

    // 根据环境选择支付方式
    const isMobile = this.isMobileDevice();
    const method = isMobile ? 'alipay.trade.wap.pay' : 'alipay.trade.page.pay';

    const result = await this.alipaySDK.pageExec(method, params);

    return {
      url: result,
      id: bizContent.outTradeNo,
    };
  }

  /**
   * 创建周期扣款支付 (订阅)
   */
  private async createCyclePayment(
    bizContent: any,
    price: any,
    successUrl?: string,
    cancelUrl?: string
  ): Promise<CheckoutResult> {
    // 支付宝周期扣款需要先签约，再进行首次支付
    const signParams = {
      bizContent: {
        ...bizContent,
        // 周期扣款相关参数
        accessParams: {
          channel: 'ALIPAYAPP',
        },
        period: this.mapIntervalToAlipayPeriod(price.interval),
        periodType: price.interval === PlanIntervals.MONTH ? 'M' : 'Y',
        executeTime: new Date(Date.now() + 24 * 60 * 60 * 1000)
          .toISOString()
          .split('T')[0], // 明天开始执行
      },
      returnUrl: successUrl,
      notifyUrl: `${process.env.NEXT_PUBLIC_APP_URL || ''}/api/webhooks/alipay`,
    };

    // 使用支付宝周期扣款签约并支付接口
    const result = await this.alipaySDK.pageExec(
      'alipay.user.agreement.page.sign',
      signParams
    );

    return {
      url: result,
      id: bizContent.outTradeNo,
    };
  }

  /**
   * 处理支付成功
   */
  private async handlePaymentSuccess(
    params: URLSearchParams,
    metadata: any
  ): Promise<void> {
    const outTradeNo = params.get('out_trade_no');
    const tradeNo = params.get('trade_no');
    const totalAmount = Number.parseFloat(params.get('total_amount') || '0');

    if (!outTradeNo) {
      console.error('缺少交易号out_trade_no');
      return;
    }

    console.log('处理支付成功:', { outTradeNo, tradeNo, metadata });

    const db = await getDb();

    // 检查是否已处理
    const existingPayment = await db
      .select({ id: payment.id })
      .from(payment)
      .where(eq(payment.sessionId, outTradeNo))
      .limit(1);

    if (existingPayment.length > 0) {
      console.log('支付已处理过:', outTradeNo);
      return;
    }

    // 创建支付记录
    const now = new Date();
    await db.insert(payment).values({
      id: nanoid(),
      priceId: metadata.priceId,
      type: metadata.type || PaymentTypes.ONE_TIME,
      userId: metadata.userId,
      customerId: metadata.customerId || `alipay_${metadata.userId}`,
      sessionId: outTradeNo,
      subscriptionId:
        metadata.type === PaymentTypes.SUBSCRIPTION ? tradeNo : undefined,
      status: 'completed',
      interval:
        metadata.type === PaymentTypes.SUBSCRIPTION
          ? metadata.interval
          : undefined,
      periodStart: now,
      periodEnd:
        metadata.type === PaymentTypes.SUBSCRIPTION
          ? new Date(
              now.getTime() +
                (metadata.interval === PlanIntervals.YEAR ? 365 : 30) *
                  24 *
                  60 *
                  60 *
                  1000
            )
          : undefined,
      createdAt: now,
      updatedAt: now,
    });

    // 处理积分奖励
    if (websiteConfig.credits?.enableCredits && metadata.userId) {
      if (metadata.type === PaymentTypes.SUBSCRIPTION) {
        await addSubscriptionCredits(metadata.userId, metadata.priceId);
      } else {
        await addLifetimeMonthlyCredits(metadata.userId, metadata.priceId);
      }
      console.log('已添加积分奖励');
    }

    // 发送通知
    if (metadata.userId) {
      await sendNotification(
        outTradeNo,
        `alipay_${metadata.userId}`,
        metadata.userId,
        totalAmount
      );
    }
  }

  /**
   * 处理积分购买
   */
  private async handleCreditPurchase(
    params: URLSearchParams,
    metadata: any
  ): Promise<void> {
    const outTradeNo = params.get('out_trade_no');
    const totalAmount = Number.parseFloat(params.get('total_amount') || '0');

    if (!outTradeNo) {
      console.error('缺少交易号out_trade_no');
      return;
    }

    console.log('处理积分购买:', { outTradeNo, metadata });

    const db = await getDb();

    // 检查是否已处理
    const existingPayment = await db
      .select({ id: payment.id })
      .from(payment)
      .where(eq(payment.sessionId, outTradeNo))
      .limit(1);

    if (existingPayment.length > 0) {
      console.log('积分购买已处理过:', outTradeNo);
      return;
    }

    // 创建支付记录
    const now = new Date();
    await db.insert(payment).values({
      id: nanoid(),
      priceId: metadata.priceId || '',
      type: PaymentTypes.ONE_TIME,
      userId: metadata.userId,
      customerId: `alipay_${metadata.userId}`,
      sessionId: outTradeNo,
      status: 'completed',
      periodStart: now,
      createdAt: now,
      updatedAt: now,
    });

    // 添加积分
    const creditPackage = getCreditPackageById(metadata.packageId);
    if (creditPackage && metadata.userId) {
      await addCredits({
        userId: metadata.userId,
        amount: Number.parseInt(metadata.credits),
        type: CREDIT_TRANSACTION_TYPE.PURCHASE_PACKAGE,
        description: `购买积分包 ${metadata.packageId} (+${metadata.credits}积分) ¥${totalAmount}`,
        paymentId: outTradeNo,
        expireDays: creditPackage.expireDays,
      });
      console.log(`已添加 ${metadata.credits} 积分`);
    }
  }

  /**
   * 处理支付关闭
   */
  private async handlePaymentClosed(
    params: URLSearchParams,
    metadata: any
  ): Promise<void> {
    const outTradeNo = params.get('out_trade_no');
    console.log('支付已关闭:', outTradeNo);

    // 可以在这里处理支付失败的逻辑
    // 比如更新数据库状态、发送通知等
  }

  /**
   * 获取产品代码
   */
  private getProductCode(paymentType: PaymentType): string {
    switch (paymentType) {
      case PaymentTypes.SUBSCRIPTION:
        return 'CYCLE_PAY_AUTH'; // 周期扣款
      case PaymentTypes.ONE_TIME:
        return 'FAST_INSTANT_TRADE_PAY'; // 即时支付
      default:
        return 'FAST_INSTANT_TRADE_PAY';
    }
  }

  /**
   * 映射间隔到支付宝周期
   */
  private mapIntervalToAlipayPeriod(interval?: PlanInterval): string {
    switch (interval) {
      case PlanIntervals.MONTH:
        return '1m';
      case PlanIntervals.YEAR:
        return '1y';
      default:
        return '1m';
    }
  }

  /**
   * 检测是否为移动设备
   */
  private isMobileDevice(): boolean {
    // 在服务端无法直接检测，可以通过传入的user-agent判断
    // 这里简化处理，实际项目中可以通过请求头判断
    return false; // 默认使用PC端支付
  }
}
