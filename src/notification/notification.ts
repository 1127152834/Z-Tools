import { sendMessageToDingTalk } from './dingtalk';
import { sendMessageToFeishu } from './feishu';
import { sendMessageToWeChatWork } from './wechat-work';

/**
 * Send a notification when a user makes a purchase
 * 使用国内通知服务: 飞书、钉钉、企业微信
 *
 * @param sessionId The payment checkout session ID
 * @param customerId The payment provider customer ID
 * @param userName The username of the customer
 * @param amount The purchase amount in the currency's main unit (e.g., dollars, not cents)
 */
export async function sendNotification(
  sessionId: string,
  customerId: string,
  userName: string,
  amount: number
): Promise<void> {
  console.log('sendNotification', sessionId, customerId, userName, amount);

  // 发送消息到飞书群
  await sendMessageToFeishu(sessionId, customerId, userName, amount);

  // 发送消息到钉钉群
  await sendMessageToDingTalk(sessionId, customerId, userName, amount);

  // 发送消息到企业微信群
  await sendMessageToWeChatWork(sessionId, customerId, userName, amount);
}
