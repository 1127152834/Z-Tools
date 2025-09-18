/**
 * 企业微信群机器人通知服务
 *
 * 支持功能:
 * - 文本消息
 * - Markdown消息
 * - 图片消息
 * - 图文消息
 *
 * docs:
 * https://developer.work.weixin.qq.com/document/path/91770
 */

/**
 * 发送消息到企业微信群
 */
export async function sendMessageToWeChatWork(
  sessionId: string,
  customerId: string,
  userName: string,
  amount: number
): Promise<void> {
  const webhookUrl = process.env.WECHAT_WORK_WEBHOOK_URL;

  if (!webhookUrl) {
    console.log(
      'WECHAT_WORK_WEBHOOK_URL not configured, skipping WeChat Work notification'
    );
    return;
  }

  try {
    // 构建消息内容 - 使用markdown格式
    const message = {
      msgtype: 'markdown',
      markdown: {
        content:
          `## 💰 新订单通知\n` +
          `> **用户**: <font color=\"info\">${userName}</font>\n` +
          `> **金额**: <font color=\"warning\">¥${amount}</font>\n` +
          `> **订单号**: ${sessionId}\n` +
          `> **客户ID**: ${customerId}\n` +
          `> **时间**: ${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}\n` +
          `\n🎉 **感谢您的支持！**`,
      },
    };

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(message),
    });

    const result = await response.json();

    if (result.errcode === 0) {
      console.log('WeChat Work notification sent successfully');
    } else {
      console.error('Failed to send WeChat Work notification:', result);
    }
  } catch (error) {
    console.error('Error sending WeChat Work notification:', error);
  }
}
