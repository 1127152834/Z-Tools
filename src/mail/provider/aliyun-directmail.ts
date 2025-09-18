import { websiteConfig } from '@/config/website';
import { getTemplate } from '@/mail';
import type {
  MailProvider,
  SendEmailResult,
  SendRawEmailParams,
  SendTemplateParams,
} from '@/mail/types';

/**
 * 阿里云邮件推送 (DirectMail) 提供商实现
 *
 * 支持功能:
 * - 单一发信
 * - 批量发信
 * - 模板邮件
 *
 * docs:
 * https://help.aliyun.com/zh/direct-mail/
 * https://mksaas.com/docs/email
 */
export class AliyunDirectMailProvider implements MailProvider {
  private accessKeyId: string;
  private accessKeySecret: string;
  private region: string;
  private from: string;

  /**
   * 初始化阿里云邮件推送提供商
   */
  constructor() {
    const accessKeyId = process.env.ALIYUN_DIRECTMAIL_ACCESS_KEY;
    const accessKeySecret = process.env.ALIYUN_DIRECTMAIL_SECRET_KEY;
    const region = process.env.ALIYUN_DIRECTMAIL_REGION || 'cn-hangzhou';
    const fromEmail = process.env.ALIYUN_DIRECTMAIL_FROM_EMAIL;

    if (!accessKeyId || !accessKeySecret) {
      throw new Error(
        'ALIYUN_DIRECTMAIL_ACCESS_KEY and ALIYUN_DIRECTMAIL_SECRET_KEY environment variables are required.'
      );
    }

    if (!fromEmail) {
      throw new Error(
        'ALIYUN_DIRECTMAIL_FROM_EMAIL environment variable is required.'
      );
    }

    this.accessKeyId = accessKeyId;
    this.accessKeySecret = accessKeySecret;
    this.region = region;
    this.from = fromEmail;
  }

  /**
   * 获取提供商名称
   */
  public getProviderName(): string {
    return 'aliyun-directmail';
  }

  /**
   * 发送模板邮件
   */
  public async sendTemplate(
    params: SendTemplateParams
  ): Promise<SendEmailResult> {
    const { to, template, context, locale } = params;

    try {
      // 获取渲染的模板
      const mailTemplate = await getTemplate({
        template,
        context,
        locale,
      });

      // 使用原始邮件发送
      return this.sendRawEmail({
        to,
        subject: mailTemplate.subject,
        html: mailTemplate.html,
        text: mailTemplate.text,
      });
    } catch (error) {
      console.error('Error sending template email:', error);
      return {
        success: false,
        error,
      };
    }
  }

  /**
   * 发送原始邮件
   */
  public async sendRawEmail(
    params: SendRawEmailParams
  ): Promise<SendEmailResult> {
    const { to, subject, html, text } = params;

    if (!this.from || !to || !subject || !html) {
      console.warn('Missing required fields for email send', {
        from: this.from,
        to,
        subject,
        html,
      });
      return {
        success: false,
        error: 'Missing required fields',
      };
    }

    try {
      // 构建阿里云API请求参数
      const params_data = {
        Action: 'SingleSendMail',
        Version: '2015-11-23',
        RegionId: this.region,
        AccessKeyId: this.accessKeyId,
        SignatureMethod: 'HMAC-SHA1',
        Timestamp: new Date().toISOString(),
        SignatureVersion: '1.0',
        SignatureNonce: Math.random().toString(),
        Format: 'JSON',
        AccountName: this.from,
        FromAlias:
          websiteConfig.mail.fromEmail?.split('<')[0].trim() || 'MkSaaS',
        AddressType: '1',
        ToAddress: Array.isArray(to) ? to.join(',') : to,
        Subject: subject,
        HtmlBody: html,
        TextBody: text || '',
      };

      // 生成签名
      const signature = this.generateSignature(params_data);
      (params_data as any).Signature = signature;

      // 发送请求
      const response = await fetch(`https://dm.${this.region}.aliyuncs.com/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams(params_data).toString(),
      });

      const result = await response.json();

      if (result.Code) {
        console.error('Aliyun DirectMail error:', result);
        return {
          success: false,
          error: result.Message || 'Unknown error',
        };
      }

      return {
        success: true,
        messageId: result.EnvId,
      };
    } catch (error) {
      console.error('Error sending email via Aliyun DirectMail:', error);
      return {
        success: false,
        error,
      };
    }
  }

  /**
   * 生成阿里云API签名
   */
  private generateSignature(params: Record<string, string>): string {
    // 1. 参数排序
    const sortedParams = Object.keys(params)
      .sort()
      .map(
        (key) => `${this.encodeRFC3986(key)}=${this.encodeRFC3986(params[key])}`
      )
      .join('&');

    // 2. 构造待签名字符串
    const stringToSign = `POST&${this.encodeRFC3986('/')}&${this.encodeRFC3986(sortedParams)}`;

    // 3. 计算签名
    const crypto = require('crypto');
    const signature = crypto
      .createHmac('sha1', `${this.accessKeySecret}&`)
      .update(stringToSign)
      .digest('base64');

    return signature;
  }

  /**
   * RFC3986 编码
   */
  private encodeRFC3986(str: string): string {
    return encodeURIComponent(str).replace(/[!'()*]/g, (c) => {
      return '%' + c.charCodeAt(0).toString(16).toUpperCase();
    });
  }
}
