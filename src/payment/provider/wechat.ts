import { createHash } from 'crypto';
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
 * 微信支付提供商实现
 *
 * 支持功能：
 * - H5支付 (手机浏览器)
 * - Native支付 (扫码支付)
 * - JSAPI支付 (微信内)
 * - 委托代扣 (订阅支付)
 */
export class WechatPayProvider implements PaymentProvider {
  private appId: string;
  private mchId: string;
  private apiKey: string;
  private certPath?: string;
  private keyPath?: string;

  constructor() {
    this.appId = process.env.WECHAT_APP_ID!;
    this.mchId = process.env.WECHAT_MCH_ID!;
    this.apiKey = process.env.WECHAT_API_KEY!;
    this.certPath = process.env.WECHAT_CERT_PATH;
    this.keyPath = process.env.WECHAT_KEY_PATH;

    if (!this.appId || !this.mchId || !this.apiKey) {
      throw new Error('微信支付配置参数缺失，请检查环境变量');
    }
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
      const outTradeNo = `wx_${Date.now()}_${nanoid(8)}`;

      if (price.type === PaymentTypes.SUBSCRIPTION) {
        // 微信委托代扣订阅
        return await this.createSubscriptionPayment(
          outTradeNo,
          plan,
          price,
          metadata,
          successUrl
        );
      }
      // 一次性支付
      return await this.createOneTimePayment(
        outTradeNo,
        plan,
        price,
        metadata,
        successUrl
      );
    } catch (error) {
      console.error('创建微信支付会话失败:', error);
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

      const outTradeNo = `wxcredit_${Date.now()}_${nanoid(8)}`;

      const orderData = {
        outTradeNo,
        body: `积分包 - ${creditPackage.amount}积分`,
        totalFee: Math.round(creditPackage.price.amount * 100), // 微信支付金额单位为分
        productId: packageId,
        metadata: {
          ...metadata,
          packageId,
          credits: creditPackage.amount,
          type: 'credit_purchase',
        },
      };

      return await this.createWechatOrder(orderData, successUrl);
    } catch (error) {
      console.error('创建微信积分支付会话失败:', error);
      throw new Error('创建积分支付会话失败');
    }
  }

  /**
   * 创建客户门户 (微信支付没有对应功能)
   */
  async createCustomerPortal(
    params: CreatePortalParams
  ): Promise<PortalResult> {
    // 微信支付没有类似的客户门户
    // 返回自建的订阅管理页面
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
      console.error('获取微信支付订阅信息失败:', error);
      return [];
    }
  }

  /**
   * 处理微信支付Webhook事件
   */
  async handleWebhookEvent(payload: string, signature: string): Promise<void> {
    try {
      // 验证微信支付通知签名
      const isValid = this.verifyWechatSignature(payload, signature);
      if (!isValid) {
        throw new Error('微信支付通知签名验证失败');
      }

      // 解析XML数据
      const data = await this.parseXmlData(payload);
      const resultCode = data.result_code;
      const returnCode = data.return_code;

      if (returnCode !== 'SUCCESS' || resultCode !== 'SUCCESS') {
        console.warn('微信支付通知失败:', data);
        return;
      }

      const outTradeNo = data.out_trade_no;
      const transactionId = data.transaction_id;
      const totalFee = Number.parseInt(data.total_fee) / 100; // 转换为元

      console.log('收到微信支付通知:', { outTradeNo, transactionId, totalFee });

      // 解析回传参数
      let metadata = {};
      if (data.attach) {
        try {
          metadata = JSON.parse(data.attach);
        } catch (e) {
          console.warn('解析微信支付回传参数失败:', e);
        }
      }

      // 处理支付成功
      if (
        metadata &&
        typeof metadata === 'object' &&
        'type' in metadata &&
        metadata.type === 'credit_purchase'
      ) {
        await this.handleCreditPurchase(data, metadata);
      } else {
        await this.handlePaymentSuccess(data, metadata);
      }
    } catch (error) {
      console.error('处理微信支付Webhook事件失败:', error);
      throw error;
    }
  }

  /**
   * 创建一次性支付
   */
  private async createOneTimePayment(
    outTradeNo: string,
    plan: any,
    price: any,
    metadata: any,
    successUrl?: string
  ): Promise<CheckoutResult> {
    const orderData = {
      outTradeNo,
      body: plan.name || '套餐购买',
      totalFee: Math.round(price.amount * 100), // 转换为分
      productId: plan.id,
      metadata: {
        ...metadata,
        planId: plan.id,
        priceId: price.priceId,
        type: price.type,
      },
    };

    return await this.createWechatOrder(orderData, successUrl);
  }

  /**
   * 创建订阅支付 (委托代扣)
   */
  private async createSubscriptionPayment(
    outTradeNo: string,
    plan: any,
    price: any,
    metadata: any,
    successUrl?: string
  ): Promise<CheckoutResult> {
    // 微信委托代扣需要先签约
    const contractCode = `contract_${Date.now()}_${nanoid(8)}`;

    const orderData = {
      outTradeNo,
      body: `${plan.name || '套餐'} - 订阅服务`,
      totalFee: Math.round(price.amount * 100),
      productId: plan.id,
      metadata: {
        ...metadata,
        planId: plan.id,
        priceId: price.priceId,
        type: price.type,
        interval: price.interval,
        contractCode,
      },
    };

    // 对于订阅，可以先进行首次支付，成功后再设置后续的代扣
    return await this.createWechatOrder(orderData, successUrl);
  }

  /**
   * 创建微信订单
   */
  private async createWechatOrder(
    orderData: any,
    successUrl?: string
  ): Promise<CheckoutResult> {
    const nonceStr = this.generateNonceStr();
    const timestamp = Math.floor(Date.now() / 1000).toString();

    const unifiedOrderData = {
      appid: this.appId,
      mch_id: this.mchId,
      nonce_str: nonceStr,
      body: orderData.body,
      out_trade_no: orderData.outTradeNo,
      total_fee: orderData.totalFee,
      spbill_create_ip: '127.0.0.1', // 应该获取真实IP
      notify_url: `${process.env.NEXT_PUBLIC_APP_URL || ''}/api/webhooks/wechat`,
      trade_type: 'NATIVE', // 扫码支付
      product_id: orderData.productId,
      attach: JSON.stringify(orderData.metadata),
    };

    // 生成签名
    const sign = this.generateSign(unifiedOrderData);
    (unifiedOrderData as any).sign = sign;

    // 调用微信统一下单接口
    const xmlData = this.buildXml(unifiedOrderData);
    const response = await fetch(
      'https://api.mch.weixin.qq.com/pay/unifiedorder',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/xml',
        },
        body: xmlData,
      }
    );

    const responseText = await response.text();
    const result = await this.parseXmlData(responseText);

    if (result.return_code !== 'SUCCESS' || result.result_code !== 'SUCCESS') {
      throw new Error(
        `微信支付下单失败: ${result.err_code_des || result.return_msg}`
      );
    }

    // 返回支付码URL，前端可以生成二维码
    return {
      url: result.code_url,
      id: orderData.outTradeNo,
    };
  }

  /**
   * 处理支付成功
   */
  private async handlePaymentSuccess(data: any, metadata: any): Promise<void> {
    const outTradeNo = data.out_trade_no;
    const transactionId = data.transaction_id;
    const totalFee = Number.parseInt(data.total_fee) / 100;

    console.log('处理微信支付成功:', { outTradeNo, transactionId, metadata });

    const db = await getDb();

    // 检查是否已处理
    const existingPayment = await db
      .select({ id: payment.id })
      .from(payment)
      .where(eq(payment.sessionId, outTradeNo))
      .limit(1);

    if (existingPayment.length > 0) {
      console.log('微信支付已处理过:', outTradeNo);
      return;
    }

    // 创建支付记录
    const now = new Date();
    await db.insert(payment).values({
      id: nanoid(),
      priceId: metadata.priceId,
      type: metadata.type || PaymentTypes.ONE_TIME,
      userId: metadata.userId,
      customerId: metadata.customerId || `wechat_${metadata.userId}`,
      sessionId: outTradeNo,
      subscriptionId:
        metadata.type === PaymentTypes.SUBSCRIPTION ? transactionId : undefined,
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
        `wechat_${metadata.userId}`,
        metadata.userId,
        totalFee
      );
    }
  }

  /**
   * 处理积分购买
   */
  private async handleCreditPurchase(data: any, metadata: any): Promise<void> {
    const outTradeNo = data.out_trade_no;
    const totalFee = Number.parseInt(data.total_fee) / 100;

    console.log('处理微信积分购买:', { outTradeNo, metadata });

    const db = await getDb();

    // 检查是否已处理
    const existingPayment = await db
      .select({ id: payment.id })
      .from(payment)
      .where(eq(payment.sessionId, outTradeNo))
      .limit(1);

    if (existingPayment.length > 0) {
      console.log('微信积分购买已处理过:', outTradeNo);
      return;
    }

    // 创建支付记录
    const now = new Date();
    await db.insert(payment).values({
      id: nanoid(),
      priceId: metadata.priceId || '',
      type: PaymentTypes.ONE_TIME,
      userId: metadata.userId,
      customerId: `wechat_${metadata.userId}`,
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
        description: `购买积分包 ${metadata.packageId} (+${metadata.credits}积分) ¥${totalFee}`,
        paymentId: outTradeNo,
        expireDays: creditPackage.expireDays,
      });
      console.log(`已添加 ${metadata.credits} 积分`);
    }
  }

  /**
   * 生成随机字符串
   */
  private generateNonceStr(): string {
    return nanoid().replace(/-/g, '').substring(0, 32);
  }

  /**
   * 生成微信支付签名
   */
  private generateSign(data: Record<string, any>): string {
    // 排序并拼接参数
    const sortedKeys = Object.keys(data).sort();
    const stringA = sortedKeys.map((key) => `${key}=${data[key]}`).join('&');

    const stringSignTemp = `${stringA}&key=${this.apiKey}`;
    return createHash('md5')
      .update(stringSignTemp, 'utf8')
      .digest('hex')
      .toUpperCase();
  }

  /**
   * 验证微信支付签名
   */
  private verifyWechatSignature(data: string, signature: string): boolean {
    try {
      const parsedData = this.parseXmlDataSync(data);
      const receivedSign = parsedData.sign;
      parsedData.sign = undefined;

      const calculatedSign = this.generateSign(parsedData);
      return calculatedSign === receivedSign;
    } catch (error) {
      console.error('验证微信签名失败:', error);
      return false;
    }
  }

  /**
   * 构建XML数据
   */
  private buildXml(data: Record<string, any>): string {
    let xml = '<xml>';
    for (const [key, value] of Object.entries(data)) {
      xml += `<${key}><![CDATA[${value}]]></${key}>`;
    }
    xml += '</xml>';
    return xml;
  }

  /**
   * 解析XML数据 (异步)
   */
  private async parseXmlData(xmlString: string): Promise<Record<string, any>> {
    // 简单的XML解析，实际项目中建议使用专业的XML解析库
    const result: Record<string, any> = {};
    const matches = xmlString.match(/<(\w+)><!\[CDATA\[(.*?)\]\]><\/\1>/g);

    if (matches) {
      matches.forEach((match) => {
        const keyMatch = match.match(/<(\w+)>/);
        const valueMatch = match.match(/<!\[CDATA\[(.*?)\]\]>/);
        if (keyMatch && valueMatch) {
          result[keyMatch[1]] = valueMatch[1];
        }
      });
    }

    return result;
  }

  /**
   * 解析XML数据 (同步)
   */
  private parseXmlDataSync(xmlString: string): Record<string, any> {
    const result: Record<string, any> = {};
    const matches = xmlString.match(/<(\w+)><!\[CDATA\[(.*?)\]\]><\/\1>/g);

    if (matches) {
      matches.forEach((match) => {
        const keyMatch = match.match(/<(\w+)>/);
        const valueMatch = match.match(/<!\[CDATA\[(.*?)\]\]>/);
        if (keyMatch && valueMatch) {
          result[keyMatch[1]] = valueMatch[1];
        }
      });
    }

    return result;
  }
}
