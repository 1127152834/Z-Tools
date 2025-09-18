import { type NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * 微信支付Webhook处理
 *
 * 由于微信支付SDK在Next.js环境中的兼容性问题，
 * 这里实现基础的webhook处理逻辑，不直接依赖payment provider
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.text();

    // 记录收到的通知
    console.log('收到微信支付通知:', body);

    // 简单的XML解析 (生产环境建议使用专门的XML解析库)
    const returnCode = extractXmlValue(body, 'return_code');
    const resultCode = extractXmlValue(body, 'result_code');
    const outTradeNo = extractXmlValue(body, 'out_trade_no');
    const transactionId = extractXmlValue(body, 'transaction_id');

    console.log('微信支付通知详情:', {
      returnCode,
      resultCode,
      outTradeNo,
      transactionId,
    });

    // 验证通知有效性 (简化处理，生产环境需要完整的签名验证)
    if (returnCode !== 'SUCCESS' || resultCode !== 'SUCCESS') {
      console.warn('微信支付通知失败:', { returnCode, resultCode });
      return new Response(
        '<xml><return_code><![CDATA[FAIL]]></return_code><return_msg><![CDATA[处理失败]]></return_msg></xml>'
      );
    }

    if (!outTradeNo) {
      console.error('微信支付通知缺少订单号');
      return new Response(
        '<xml><return_code><![CDATA[FAIL]]></return_code><return_msg><![CDATA[缺少订单号]]></return_msg></xml>'
      );
    }

    // 支付成功处理
    console.log('微信支付成功:', outTradeNo);

    // TODO: 在这里添加支付成功后的业务处理逻辑
    // 例如：更新数据库、发送通知、添加积分等

    // 返回成功响应给微信
    return new Response(
      '<xml><return_code><![CDATA[SUCCESS]]></return_code><return_msg><![CDATA[OK]]></return_msg></xml>'
    );
  } catch (error) {
    console.error('处理微信支付Webhook失败:', error);
    return new Response(
      '<xml><return_code><![CDATA[FAIL]]></return_code><return_msg><![CDATA[系统错误]]></return_msg></xml>'
    );
  }
}

/**
 * 从XML中提取指定字段的值
 */
function extractXmlValue(xml: string, field: string): string | null {
  const pattern = new RegExp(`<${field}><!\\[CDATA\\[(.*?)\\]\\]></${field}>`);
  const match = xml.match(pattern);
  return match ? match[1] : null;
}
