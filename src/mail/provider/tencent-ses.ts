import { websiteConfig } from '@/config/website';
import { getTemplate } from '@/mail';
import type {
  MailProvider,
  SendEmailResult,
  SendRawEmailParams,
  SendTemplateParams,
} from '@/mail/types';

/**
 * 腾讯云邮件推送 (SES) 提供商实现
 *
 * 支持功能:
 * - 单封邮件发送
 * - 批量邮件发送
 * - HTML和文本格式
 *
 * docs:
 * https://cloud.tencent.com/document/product/1288
 * https://mksaas.com/docs/email
 */
export class TencentSESProvider implements MailProvider {
  private secretId: string;
  private secretKey: string;
  private region: string;
  private from: string;

  /**
   * 初始化腾讯云邮件推送提供商
   */
  constructor() {
    const secretId = process.env.TENCENT_SES_SECRET_ID;
    const secretKey = process.env.TENCENT_SES_SECRET_KEY;
    const region = process.env.TENCENT_SES_REGION || 'ap-beijing';
    const fromEmail = process.env.ALIYUN_DIRECTMAIL_FROM_EMAIL; // 使用相同的发件邮箱配置

    if (!secretId || !secretKey) {
      throw new Error(
        'TENCENT_SES_SECRET_ID and TENCENT_SES_SECRET_KEY environment variables are required.'
      );
    }

    if (!fromEmail && !websiteConfig.mail.fromEmail) {
      throw new Error(
        'ALIYUN_DIRECTMAIL_FROM_EMAIL environment variable or websiteConfig.mail.fromEmail is required.'
      );
    }

    this.secretId = secretId;
    this.secretKey = secretKey;
    this.region = region;
    this.from =
      fromEmail || websiteConfig.mail.fromEmail || 'noreply@example.com';
  }

  /**
   * 获取提供商名称
   */
  public getProviderName(): string {
    return 'tencent-ses';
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
      // 构建腾讯云API请求参数
      const requestData = {
        Action: 'SendEmail',
        Version: '2020-10-02',
        Region: this.region,
        FromEmailAddress: this.from,
        Destination: Array.isArray(to) ? to : [to],
        Subject: subject,
        SimpleContent: {
          Html: html,
          Text: text || '',
        },
      };

      // 生成签名和请求头
      const headers = this.generateHeaders(requestData);

      // 发送请求
      const response = await fetch(`https://ses.tencentcloudapi.com/`, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestData),
      });

      const result = await response.json();

      if (result.Response?.Error) {
        console.error('Tencent SES error:', result.Response.Error);
        return {
          success: false,
          error: result.Response.Error.Message || 'Unknown error',
        };
      }

      return {
        success: true,
        messageId: result.Response?.MessageId,
      };
    } catch (error) {
      console.error('Error sending email via Tencent SES:', error);
      return {
        success: false,
        error,
      };
    }
  }

  /**
   * 生成腾讯云API请求头
   */
  private generateHeaders(requestData: any): Record<string, string> {
    const crypto = require('crypto');
    const timestamp = Math.floor(Date.now() / 1000);
    const date = new Date(timestamp * 1000).toISOString().split('T')[0];

    // 1. 拼接规范请求串
    const canonicalRequest = [
      'POST',
      '/',
      '',
      'content-type:application/json; charset=utf-8',
      `host:ses.tencentcloudapi.com`,
      '',
      'content-type;host',
      crypto
        .createHash('sha256')
        .update(JSON.stringify(requestData))
        .digest('hex'),
    ].join('\n');

    // 2. 拼接待签名字符串
    const credentialScope = `${date}/ses/tc3_request`;
    const stringToSign = [
      'TC3-HMAC-SHA256',
      timestamp,
      credentialScope,
      crypto.createHash('sha256').update(canonicalRequest).digest('hex'),
    ].join('\n');

    // 3. 计算签名
    const kDate = crypto
      .createHmac('sha256', `TC3${this.secretKey}`)
      .update(date)
      .digest();
    const kService = crypto.createHmac('sha256', kDate).update('ses').digest();
    const kSigning = crypto
      .createHmac('sha256', kService)
      .update('tc3_request')
      .digest();
    const signature = crypto
      .createHmac('sha256', kSigning)
      .update(stringToSign)
      .digest('hex');

    // 4. 拼接Authorization
    const authorization = [
      'TC3-HMAC-SHA256',
      `Credential=${this.secretId}/${credentialScope}`,
      'SignedHeaders=content-type;host',
      `Signature=${signature}`,
    ].join(', ');

    return {
      'Content-Type': 'application/json; charset=utf-8',
      Host: 'ses.tencentcloudapi.com',
      Authorization: authorization,
      'X-TC-Action': 'SendEmail',
      'X-TC-Version': '2020-10-02',
      'X-TC-Region': this.region,
      'X-TC-Timestamp': timestamp.toString(),
    };
  }
}
