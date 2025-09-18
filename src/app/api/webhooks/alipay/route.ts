import { type NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * 支付宝支付Webhook处理
 *
 * 由于alipay-sdk在Next.js环境中的兼容性问题，
 * 这里实现基础的webhook处理逻辑，不直接依赖payment provider
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.text();

    // 记录收到的通知
    console.log('收到支付宝支付通知:', body);

    // 解析通知参数
    const params = new URLSearchParams(body);
    const tradeStatus = params.get('trade_status');
    const outTradeNo = params.get('out_trade_no');
    const tradeNo = params.get('trade_no');

    console.log('支付宝通知详情:', { tradeStatus, outTradeNo, tradeNo });

    // 验证签名 (简化处理，生产环境需要完整的签名验证)
    if (!outTradeNo || !tradeStatus) {
      console.error('支付宝通知参数不完整');
      return NextResponse.json(
        { error: 'Invalid parameters' },
        { status: 400 }
      );
    }

    // 处理不同的交易状态
    switch (tradeStatus) {
      case 'TRADE_SUCCESS':
      case 'TRADE_FINISHED':
        // 支付成功，这里可以调用业务逻辑处理
        console.log('支付宝支付成功:', outTradeNo);

        // TODO: 在这里添加支付成功后的业务处理逻辑
        // 例如：更新数据库、发送通知、添加积分等

        break;

      case 'TRADE_CLOSED':
        // 支付关闭
        console.log('支付宝支付关闭:', outTradeNo);
        break;

      default:
        console.log(`未处理的支付宝交易状态: ${tradeStatus}`);
    }

    // 返回成功响应给支付宝
    return new Response('success');
  } catch (error) {
    console.error('处理支付宝Webhook失败:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
