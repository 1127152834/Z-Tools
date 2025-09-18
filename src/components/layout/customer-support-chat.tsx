'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { authClient } from '@/lib/auth-client';
import { cn } from '@/lib/utils';
import {
  ChevronDown,
  ChevronUp,
  Headphones,
  MessageCircle,
  Minimize2,
  Send,
  User,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

interface Message {
  id: string;
  content: string;
  senderType: 'user' | 'support' | 'system';
  senderName: string;
  createdAt: string;
  messageType: 'text' | 'image' | 'file';
}

interface ChatSession {
  id: string;
  subject: string;
  status: 'open' | 'closed' | 'resolved';
  createdAt: string;
  lastActivityAt: string;
}

export default function CustomerSupportChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [currentSession, setCurrentSession] = useState<ChatSession | null>(
    null
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [guestInfo, setGuestInfo] = useState({ name: '', email: '' });
  const [showGuestForm, setShowGuestForm] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatPollingRef = useRef<NodeJS.Timeout | null>(null);

  // 滚动到消息底部
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen && messages.length > 0) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  // 轮询获取新消息
  const startPolling = () => {
    if (chatPollingRef.current) {
      clearInterval(chatPollingRef.current);
    }

    chatPollingRef.current = setInterval(async () => {
      if (currentSession?.id) {
        await fetchMessages();
      }
    }, 3000); // 每3秒轮询一次
  };

  const stopPolling = () => {
    if (chatPollingRef.current) {
      clearInterval(chatPollingRef.current);
      chatPollingRef.current = null;
    }
  };

  useEffect(() => {
    if (isOpen && currentSession) {
      startPolling();
    } else {
      stopPolling();
    }

    return () => stopPolling();
  }, [isOpen, currentSession]);

  // 创建新的聊天会话
  const createSession = async (subject = '客服咨询') => {
    setIsConnecting(true);
    try {
      const session = await authClient.getSession();
      const isLoggedIn = !!session?.data?.user;

      const response = await fetch('/api/support/chat/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          subject,
          guestName: isLoggedIn ? undefined : guestInfo.name,
          guestEmail: isLoggedIn ? undefined : guestInfo.email,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setCurrentSession(data.session);
        setMessages([]);
        // 发送欢迎消息
        await sendWelcomeMessage(data.session.id);
      } else {
        toast.error('创建聊天会话失败');
      }
    } catch (error) {
      console.error('Failed to create session:', error);
      toast.error('连接客服失败，请稍后重试');
    } finally {
      setIsConnecting(false);
    }
  };

  // 发送欢迎消息
  const sendWelcomeMessage = async (sessionId: string) => {
    const welcomeMessages = [
      {
        content: '您好！欢迎使用客服聊天服务，我们将尽快为您安排客服人员。',
        senderType: 'system' as const,
        senderName: '系统',
      },
      {
        content: '请简单描述您的问题，我们会尽快回复您。',
        senderType: 'system' as const,
        senderName: '系统',
      },
    ];

    for (const msg of welcomeMessages) {
      try {
        await fetch('/api/support/chat/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            sessionId,
            content: msg.content,
            messageType: 'text',
          }),
        });
      } catch (error) {
        console.error('Failed to send welcome message:', error);
      }
    }

    await fetchMessages();
  };

  // 获取消息列表
  const fetchMessages = async () => {
    if (!currentSession?.id) return;

    try {
      const response = await fetch(
        `/api/support/chat/messages?sessionId=${currentSession.id}`
      );
      const data = await response.json();

      if (data.success) {
        setMessages(data.messages);
      }
    } catch (error) {
      console.error('Failed to fetch messages:', error);
    }
  };

  // 发送消息
  const sendMessage = async () => {
    if (!newMessage.trim() || !currentSession?.id || isLoading) return;

    setIsLoading(true);
    const messageContent = newMessage.trim();
    setNewMessage('');

    try {
      const response = await fetch('/api/support/chat/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionId: currentSession.id,
          content: messageContent,
          messageType: 'text',
        }),
      });

      const data = await response.json();

      if (data.success) {
        await fetchMessages();
      } else {
        toast.error('发送消息失败');
        setNewMessage(messageContent); // 恢复消息内容
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      toast.error('发送消息失败');
      setNewMessage(messageContent); // 恢复消息内容
    } finally {
      setIsLoading(false);
    }
  };

  // 处理键盘事件
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // 开始聊天
  const startChat = async () => {
    const session = await authClient.getSession();

    if (!session?.data?.user && (!guestInfo.name || !guestInfo.email)) {
      setShowGuestForm(true);
      return;
    }

    setShowGuestForm(false);
    await createSession();
  };

  // 渲染游客信息表单
  const renderGuestForm = () => (
    <div className="p-4 space-y-4">
      <div className="text-center mb-4">
        <h3 className="font-semibold text-lg">开始客服聊天</h3>
        <p className="text-sm text-muted-foreground">
          请填写您的信息，以便我们更好地为您服务
        </p>
      </div>

      <div className="space-y-3">
        <Input
          placeholder="您的姓名"
          value={guestInfo.name}
          onChange={(e) =>
            setGuestInfo((prev) => ({ ...prev, name: e.target.value }))
          }
        />
        <Input
          type="email"
          placeholder="您的邮箱"
          value={guestInfo.email}
          onChange={(e) =>
            setGuestInfo((prev) => ({ ...prev, email: e.target.value }))
          }
        />
      </div>

      <div className="flex gap-2">
        <Button
          variant="outline"
          onClick={() => setShowGuestForm(false)}
          className="flex-1"
        >
          取消
        </Button>
        <Button
          onClick={startChat}
          disabled={!guestInfo.name || !guestInfo.email}
          className="flex-1"
        >
          开始聊天
        </Button>
      </div>
    </div>
  );

  // 渲染消息
  const renderMessage = (message: Message) => (
    <div
      key={message.id}
      className={cn(
        'flex gap-3 p-3',
        message.senderType === 'user' ? 'justify-end' : 'justify-start'
      )}
    >
      {message.senderType !== 'user' && (
        <Avatar className="w-8 h-8">
          <AvatarFallback>
            {message.senderType === 'support' ? (
              <Headphones className="w-4 h-4" />
            ) : (
              '系'
            )}
          </AvatarFallback>
        </Avatar>
      )}

      <div
        className={cn(
          'max-w-[70%] rounded-lg px-3 py-2',
          message.senderType === 'user'
            ? 'bg-primary text-primary-foreground ml-auto'
            : message.senderType === 'support'
              ? 'bg-muted'
              : 'bg-amber-50 border border-amber-200'
        )}
      >
        {message.senderType !== 'user' && (
          <div className="text-xs text-muted-foreground mb-1">
            {message.senderName}
          </div>
        )}
        <div className="text-sm">{message.content}</div>
        <div className="text-xs opacity-70 mt-1">
          {new Date(message.createdAt).toLocaleTimeString('zh-CN', {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </div>
      </div>

      {message.senderType === 'user' && (
        <Avatar className="w-8 h-8">
          <AvatarFallback>
            <User className="w-4 h-4" />
          </AvatarFallback>
        </Avatar>
      )}
    </div>
  );

  // 聊天窗口按钮
  if (!isOpen) {
    return (
      <div className="fixed bottom-6 right-6 z-50">
        <Button
          onClick={() => setIsOpen(true)}
          size="lg"
          className="rounded-full w-14 h-14 shadow-lg hover:shadow-xl transition-all duration-300"
        >
          <MessageCircle className="w-6 h-6" />
        </Button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <Card className="w-80 h-96 shadow-2xl border-0">
        {/* 标题栏 */}
        <CardHeader className="p-3 bg-primary text-primary-foreground rounded-t-lg">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <MessageCircle className="w-4 h-4" />
              客服聊天
              {currentSession && (
                <Badge variant="secondary" className="text-xs">
                  {currentSession.status === 'open' ? '进行中' : '已结束'}
                </Badge>
              )}
            </CardTitle>
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="sm"
                className="w-6 h-6 p-0 text-primary-foreground hover:bg-primary-foreground/20"
                onClick={() => setIsMinimized(!isMinimized)}
              >
                {isMinimized ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-6 h-6 p-0 text-primary-foreground hover:bg-primary-foreground/20"
                onClick={() => {
                  setIsOpen(false);
                  setIsMinimized(false);
                }}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>

        {/* 聊天内容 */}
        {!isMinimized && (
          <CardContent className="p-0 flex flex-col h-80">
            {!currentSession ? (
              // 未开始聊天的状态
              <div className="flex-1 flex items-center justify-center">
                {showGuestForm ? (
                  renderGuestForm()
                ) : (
                  <div className="text-center p-4">
                    <MessageCircle className="w-12 h-12 mx-auto mb-3 text-muted-foreground" />
                    <h3 className="font-semibold mb-2">需要帮助吗？</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      点击下方按钮开始与客服聊天
                    </p>
                    <Button
                      onClick={startChat}
                      disabled={isConnecting}
                      className="w-full"
                    >
                      {isConnecting ? '连接中...' : '开始聊天'}
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* 消息列表 */}
                <ScrollArea className="flex-1 p-2">
                  <div className="space-y-2">
                    {messages.map(renderMessage)}
                    <div ref={messagesEndRef} />
                  </div>
                </ScrollArea>

                {/* 输入区域 */}
                <div className="p-3 border-t bg-muted/30">
                  <div className="flex gap-2">
                    <Input
                      placeholder="输入消息..."
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={handleKeyPress}
                      disabled={isLoading}
                      className="flex-1"
                    />
                    <Button
                      onClick={sendMessage}
                      disabled={!newMessage.trim() || isLoading}
                      size="sm"
                    >
                      <Send className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        )}
      </Card>
    </div>
  );
}
