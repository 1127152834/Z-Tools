import { getMailProvider } from '@/mail';
import type {
  CheckSubscribeStatusParams,
  NewsletterProvider,
  SubscribeParams,
  UnsubscribeParams,
} from '@/newsletter/types';

/**
 * 邮件通用 Newsletter 提供商
 *
 * 基于已配置的邮件服务提供商(阿里云DirectMail或腾讯云SES)
 * 实现newsletter订阅功能
 *
 * 注意: 这是一个简化实现，实际生产环境建议使用专业的邮件营销服务
 */
export class MailNewsletterProvider implements NewsletterProvider {
  private subscriberEmails: Set<string> = new Set();

  constructor() {
    // 可以从数据库或其他存储中加载已订阅的邮箱
    this.loadSubscribers();
  }

  /**
   * 获取提供商名称
   */
  public getProviderName(): string {
    return 'mail-newsletter';
  }

  /**
   * 订阅newsletter
   */
  public async subscribe(params: SubscribeParams): Promise<boolean> {
    const { email } = params;

    try {
      // 1. 添加到订阅列表
      this.subscriberEmails.add(email);

      // 2. 发送欢迎邮件
      const mailProvider = getMailProvider();
      const result = await mailProvider.sendTemplate({
        to: email,
        template: 'subscribeNewsletter',
        context: {
          email,
          unsubscribeUrl: `${process.env.NEXT_PUBLIC_APP_URL}/newsletter/unsubscribe?email=${encodeURIComponent(email)}`,
        },
      });

      // 3. 保存订阅状态到存储
      await this.saveSubscriber(email);

      console.log(`Newsletter subscription successful for ${email}`);
      return result.success;
    } catch (error) {
      console.error('Error subscribing to newsletter:', error);
      return false;
    }
  }

  /**
   * 取消订阅newsletter
   */
  public async unsubscribe(params: UnsubscribeParams): Promise<boolean> {
    const { email } = params;

    try {
      // 1. 从订阅列表移除
      this.subscriberEmails.delete(email);

      // 2. 从存储中移除
      await this.removeSubscriber(email);

      console.log(`Newsletter unsubscription successful for ${email}`);
      return true;
    } catch (error) {
      console.error('Error unsubscribing from newsletter:', error);
      return false;
    }
  }

  /**
   * 检查订阅状态
   */
  public async checkSubscribeStatus(
    params: CheckSubscribeStatusParams
  ): Promise<boolean> {
    const { email } = params;
    return this.subscriberEmails.has(email);
  }

  /**
   * 发送newsletter到所有订阅者
   */
  public async sendNewsletter(
    subject: string,
    content: string
  ): Promise<boolean> {
    try {
      const mailProvider = getMailProvider();
      const subscribers = Array.from(this.subscriberEmails);

      // 批量发送邮件
      const promises = subscribers.map((email) =>
        mailProvider.sendRawEmail({
          to: email,
          subject,
          html: content,
          text: content.replace(/<[^>]*>/g, ''), // 简单的HTML转文本
        })
      );

      const results = await Promise.all(promises);
      const successCount = results.filter((r) => r.success).length;

      console.log(
        `Newsletter sent to ${successCount}/${subscribers.length} subscribers`
      );
      return successCount > 0;
    } catch (error) {
      console.error('Error sending newsletter:', error);
      return false;
    }
  }

  /**
   * 加载订阅者(从数据库或文件)
   * 这里是简化实现，实际应该从数据库加载
   */
  private async loadSubscribers(): Promise<void> {
    try {
      // TODO: 从数据库加载订阅者
      // const subscribers = await db.select().from(newsletter_subscribers);
      // subscribers.forEach(sub => this.subscriberEmails.add(sub.email));
      console.log('Newsletter subscribers loaded');
    } catch (error) {
      console.error('Error loading newsletter subscribers:', error);
    }
  }

  /**
   * 保存订阅者到存储
   * 这里是简化实现，实际应该保存到数据库
   */
  private async saveSubscriber(email: string): Promise<void> {
    try {
      // TODO: 保存到数据库
      // await db.insert(newsletter_subscribers).values({ email, createdAt: new Date() });
      console.log(`Newsletter subscriber saved: ${email}`);
    } catch (error) {
      console.error('Error saving newsletter subscriber:', error);
    }
  }

  /**
   * 从存储中移除订阅者
   * 这里是简化实现，实际应该从数据库删除
   */
  private async removeSubscriber(email: string): Promise<void> {
    try {
      // TODO: 从数据库删除
      // await db.delete(newsletter_subscribers).where(eq(newsletter_subscribers.email, email));
      console.log(`Newsletter subscriber removed: ${email}`);
    } catch (error) {
      console.error('Error removing newsletter subscriber:', error);
    }
  }
}
