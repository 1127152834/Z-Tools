import { getDb } from '@/db';
import { customerSupportSession } from '@/db/schema';
import { auth } from '@/lib/auth';
import { desc, eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

// 创建聊天会话的请求schema
const createSessionSchema = z.object({
  subject: z.string().optional(),
  guestEmail: z.string().email().optional(),
  guestName: z.string().optional(),
});

// 创建新的客服聊天会话
export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    const body = await request.json();
    const { subject, guestEmail, guestName } = createSessionSchema.parse(body);

    const db = await getDb();
    const sessionId = nanoid();

    // 如果用户已登录，使用用户ID，否则创建游客会话
    const newSession = await db
      .insert(customerSupportSession)
      .values({
        id: sessionId,
        userId: session?.user?.id || null,
        guestId: session?.user?.id ? null : nanoid(),
        guestEmail: guestEmail || null,
        guestName: guestName || null,
        subject: subject || '客服咨询',
        status: 'open',
        priority: 'normal',
      })
      .returning();

    return NextResponse.json({
      success: true,
      session: newSession[0],
    });
  } catch (error) {
    console.error('Failed to create support session:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create support session' },
      { status: 500 }
    );
  }
}

// 获取用户的聊天会话列表
export async function GET(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const db = await getDb();
    const sessions = await db
      .select()
      .from(customerSupportSession)
      .where(eq(customerSupportSession.userId, session.user.id))
      .orderBy(desc(customerSupportSession.lastActivityAt));

    return NextResponse.json({
      success: true,
      sessions,
    });
  } catch (error) {
    console.error('Failed to fetch support sessions:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch support sessions' },
      { status: 500 }
    );
  }
}
