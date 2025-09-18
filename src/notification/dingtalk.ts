/**
 * 钉钉群机器人通知服务
 *
 * 支持功能:
 * - 文本消息
 * - Markdown消息
 * - 链接消息
 * - 安全设置(关键词、签名)
 *
 * docs:
 * https://developers.dingtalk.com/document/robots/custom-robot-access
 */

/**
 * 发送消息到钉钉群
 */
export async function sendMessageToDingTalk(
  sessionId: string,
  customerId: string,
  userName: string,
  amount: number
): Promise<void> {
  const webhookUrl = process.env.DINGTALK_WEBHOOK_URL;
  const secret = process.env.DINGTALK_SECRET;

  if (!webhookUrl) {
    console.log(
      'DINGTALK_WEBHOOK_URL not configured, skipping DingTalk notification'
    );
    return;
  }

  try {
    let finalUrl = webhookUrl;

    // 如果配置了签名，生成签名参数
    if (secret) {
      const timestamp = Date.now();
      const crypto = require('crypto');
      const stringToSign = `${timestamp}\n${secret}`;
      const sign = crypto
        .createHmac('sha256', secret)
        .update(stringToSign)
        .digest('base64');

      finalUrl += `&timestamp=${timestamp}&sign=${encodeURIComponent(sign)}`;
    }

    // 构建消息内容
    const message = {
      msgtype: 'markdown',
      markdown: {
        title: '💰 新订单通知',
        text:
          `### 💰 新订单通知\n\n` +
          `**用户**: ${userName}\n\n` +
          `**金额**: ¥${amount}\n\n` +
          `**订单号**: ${sessionId}\n\n` +
          `**客户ID**: ${customerId}\n\n` +
          `**时间**: ${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}\n\n` +
          `---\n\n` +
          `🎉 感谢您的支持！`,
      },
      // @所有人 (可选)
      at: {
        isAtAll: false,
      },
    };

    const response = await fetch(finalUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(message),
    });

    const result = await response.json();

    if (result.errcode === 0) {
      console.log('DingTalk notification sent successfully');
    } else {
      console.error('Failed to send DingTalk notification:', result);
    }
  } catch (error) {
    console.error('Error sending DingTalk notification:', error);
  }
}
