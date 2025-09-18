import { getDb } from '@/db';
import { customerSupportMessage, customerSupportSession } from '@/db/schema';
import { auth } from '@/lib/auth';
import { and, desc, eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

// 发送消息的请求schema
const sendMessageSchema = z.object({
  sessionId: z.string(),
  content: z.string().min(1),
  messageType: z.enum(['text', 'image', 'file']).default('text'),
  attachmentUrl: z.string().optional(),
});

// 发送新消息
export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    const body = await request.json();
    const { sessionId, content, messageType, attachmentUrl } =
      sendMessageSchema.parse(body);

    const db = await getDb();

    // 验证会话是否存在且用户有权限
    const chatSession = await db
      .select()
      .from(customerSupportSession)
      .where(eq(customerSupportSession.id, sessionId))
      .limit(1);

    if (!chatSession[0]) {
      return NextResponse.json(
        { success: false, error: 'Session not found' },
        { status: 404 }
      );
    }

    // 检查权限：用户只能在自己的会话中发送消息
    const isAuthorized =
      session?.user?.id === chatSession[0].userId ||
      (!session?.user?.id && chatSession[0].guestId);

    if (!isAuthorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 403 }
      );
    }

    // 创建新消息
    const messageId = nanoid();
    const newMessage = await db
      .insert(customerSupportMessage)
      .values({
        id: messageId,
        sessionId,
        senderId: session?.user?.id || null,
        senderType: 'user',
        senderName: session?.user?.name || chatSession[0].guestName || '访客',
        content,
        messageType,
        attachmentUrl,
      })
      .returning();

    // 更新会话的最后活动时间
    await db
      .update(customerSupportSession)
      .set({
        lastActivityAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(customerSupportSession.id, sessionId));

    return NextResponse.json({
      success: true,
      message: newMessage[0],
    });
  } catch (error) {
    console.error('Failed to send message:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to send message' },
      { status: 500 }
    );
  }
}

// 获取会话消息列表
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    if (!sessionId) {
      return NextResponse.json(
        { success: false, error: 'Session ID is required' },
        { status: 400 }
      );
    }

    const session = await auth.api.getSession({
      headers: request.headers,
    });

    const db = await getDb();

    // 验证会话是否存在且用户有权限
    const chatSession = await db
      .select()
      .from(customerSupportSession)
      .where(eq(customerSupportSession.id, sessionId))
      .limit(1);

    if (!chatSession[0]) {
      return NextResponse.json(
        { success: false, error: 'Session not found' },
        { status: 404 }
      );
    }

    // 检查权限
    const isAuthorized =
      session?.user?.id === chatSession[0].userId ||
      (!session?.user?.id && chatSession[0].guestId);

    if (!isAuthorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 403 }
      );
    }

    // 获取消息列表
    const messages = await db
      .select()
      .from(customerSupportMessage)
      .where(eq(customerSupportMessage.sessionId, sessionId))
      .orderBy(customerSupportMessage.createdAt);

    return NextResponse.json({
      success: true,
      messages,
      session: chatSession[0],
    });
  } catch (error) {
    console.error('Failed to fetch messages:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch messages' },
      { status: 500 }
    );
  }
}
