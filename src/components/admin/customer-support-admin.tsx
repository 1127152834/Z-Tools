'use client';

import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import {
  AlertCircle,
  CheckCircle,
  Clock,
  Headphones,
  MessageCircle,
  Send,
  User,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

interface Message {
  id: string;
  content: string;
  senderType: 'user' | 'support' | 'system';
  senderName: string;
  createdAt: string;
}

interface ChatSession {
  id: string;
  subject: string;
  status: 'open' | 'closed' | 'resolved';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  guestName?: string;
  guestEmail?: string;
  userName?: string;
  createdAt: string;
  lastActivityAt: string;
}

export default function CustomerSupportAdmin() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [selectedSession, setSelectedSession] = useState<ChatSession | null>(
    null
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('open');

  // 获取客服会话列表
  const fetchSessions = async () => {
    try {
      const response = await fetch('/api/admin/support/sessions');
      const data = await response.json();
      if (data.success) {
        setSessions(data.sessions);
      }
    } catch (error) {
      console.error('Failed to fetch sessions:', error);
    }
  };

  // 获取会话消息
  const fetchMessages = async (sessionId: string) => {
    try {
      const response = await fetch(
        `/api/support/chat/messages?sessionId=${sessionId}`
      );
      const data = await response.json();
      if (data.success) {
        setMessages(data.messages);
      }
    } catch (error) {
      console.error('Failed to fetch messages:', error);
    }
  };

  // 发送客服回复
  const sendSupportMessage = async () => {
    if (!newMessage.trim() || !selectedSession?.id || isLoading) return;

    setIsLoading(true);
    const messageContent = newMessage.trim();
    setNewMessage('');

    try {
      const response = await fetch('/api/admin/support/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionId: selectedSession.id,
          content: messageContent,
          senderType: 'support',
        }),
      });

      const data = await response.json();
      if (data.success) {
        await fetchMessages(selectedSession.id);
      } else {
        toast.error('发送消息失败');
        setNewMessage(messageContent);
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      toast.error('发送消息失败');
      setNewMessage(messageContent);
    } finally {
      setIsLoading(false);
    }
  };

  // 更新会话状态
  const updateSessionStatus = async (
    sessionId: string,
    status: 'open' | 'closed' | 'resolved'
  ) => {
    try {
      const response = await fetch(`/api/admin/support/sessions/${sessionId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status }),
      });

      const data = await response.json();
      if (data.success) {
        await fetchSessions();
        if (selectedSession?.id === sessionId) {
          setSelectedSession({ ...selectedSession, status });
        }
        toast.success('会话状态已更新');
      }
    } catch (error) {
      console.error('Failed to update session status:', error);
      toast.error('更新会话状态失败');
    }
  };

  useEffect(() => {
    fetchSessions();
    const interval = setInterval(fetchSessions, 5000); // 每5秒刷新一次
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (selectedSession) {
      fetchMessages(selectedSession.id);
      const interval = setInterval(
        () => fetchMessages(selectedSession.id),
        3000
      );
      return () => clearInterval(interval);
    }
  }, [selectedSession]);

  const filteredSessions = sessions.filter((session) => {
    if (activeTab === 'open') return session.status === 'open';
    if (activeTab === 'closed') return session.status === 'closed';
    if (activeTab === 'resolved') return session.status === 'resolved';
    return true;
  });

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'destructive';
      case 'high':
        return 'destructive';
      case 'normal':
        return 'secondary';
      case 'low':
        return 'outline';
      default:
        return 'secondary';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'open':
        return <AlertCircle className="w-4 h-4 text-orange-500" />;
      case 'closed':
        return <CheckCircle className="w-4 h-4 text-gray-500" />;
      case 'resolved':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      default:
        return <MessageCircle className="w-4 h-4" />;
    }
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* 左侧会话列表 */}
      <div className="w-1/3 bg-white border-r">
        <div className="p-4 border-b">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Headphones className="w-5 h-5" />
            客服管理后台
          </h2>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full grid grid-cols-3">
            <TabsTrigger value="open">待处理</TabsTrigger>
            <TabsTrigger value="resolved">已解决</TabsTrigger>
            <TabsTrigger value="closed">已关闭</TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="mt-0">
            <ScrollArea className="h-[calc(100vh-120px)]">
              <div className="p-2 space-y-2">
                {filteredSessions.map((session) => (
                  <Card
                    key={session.id}
                    className={cn(
                      'cursor-pointer transition-colors hover:bg-gray-50',
                      selectedSession?.id === session.id &&
                        'ring-2 ring-primary'
                    )}
                    onClick={() => setSelectedSession(session)}
                  >
                    <CardContent className="p-3">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(session.status)}
                          <h3 className="font-medium text-sm truncate">
                            {session.subject}
                          </h3>
                        </div>
                        <Badge
                          variant={getPriorityColor(session.priority)}
                          className="text-xs"
                        >
                          {session.priority}
                        </Badge>
                      </div>

                      <div className="text-xs text-gray-600 mb-2">
                        <div className="flex items-center gap-1">
                          <User className="w-3 h-3" />
                          {session.userName || session.guestName || '匿名用户'}
                        </div>
                        <div className="flex items-center gap-1 mt-1">
                          <Clock className="w-3 h-3" />
                          {new Date(session.lastActivityAt).toLocaleString(
                            'zh-CN'
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {filteredSessions.length === 0 && (
                  <div className="text-center text-gray-500 py-8">
                    <MessageCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>
                      暂无
                      {activeTab === 'open'
                        ? '待处理'
                        : activeTab === 'resolved'
                          ? '已解决'
                          : '已关闭'}
                      的会话
                    </p>
                  </div>
                )}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </div>

      {/* 右侧聊天界面 */}
      <div className="flex-1 flex flex-col">
        {selectedSession ? (
          <>
            {/* 聊天标题栏 */}
            <div className="p-4 border-b bg-white">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">{selectedSession.subject}</h3>
                  <p className="text-sm text-gray-600">
                    {selectedSession.userName ||
                      selectedSession.guestName ||
                      '匿名用户'}
                    {selectedSession.guestEmail &&
                      ` (${selectedSession.guestEmail})`}
                  </p>
                </div>
                <div className="flex gap-2">
                  {selectedSession.status === 'open' && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          updateSessionStatus(selectedSession.id, 'resolved')
                        }
                      >
                        标记已解决
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          updateSessionStatus(selectedSession.id, 'closed')
                        }
                      >
                        关闭会话
                      </Button>
                    </>
                  )}
                  {selectedSession.status !== 'open' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        updateSessionStatus(selectedSession.id, 'open')
                      }
                    >
                      重新打开
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* 消息列表 */}
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      'flex gap-3',
                      message.senderType === 'support'
                        ? 'justify-end'
                        : 'justify-start'
                    )}
                  >
                    {message.senderType !== 'support' && (
                      <Avatar className="w-8 h-8">
                        <AvatarFallback>
                          {message.senderType === 'user' ? (
                            <User className="w-4 h-4" />
                          ) : (
                            '系'
                          )}
                        </AvatarFallback>
                      </Avatar>
                    )}

                    <div
                      className={cn(
                        'max-w-[70%] rounded-lg px-3 py-2',
                        message.senderType === 'support'
                          ? 'bg-primary text-primary-foreground'
                          : message.senderType === 'user'
                            ? 'bg-gray-100'
                            : 'bg-amber-50 border border-amber-200'
                      )}
                    >
                      {message.senderType !== 'support' && (
                        <div className="text-xs text-gray-600 mb-1">
                          {message.senderName}
                        </div>
                      )}
                      <div className="text-sm">{message.content}</div>
                      <div className="text-xs opacity-70 mt-1">
                        {new Date(message.createdAt).toLocaleString('zh-CN')}
                      </div>
                    </div>

                    {message.senderType === 'support' && (
                      <Avatar className="w-8 h-8">
                        <AvatarFallback>
                          <Headphones className="w-4 h-4" />
                        </AvatarFallback>
                      </Avatar>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>

            {/* 消息输入区域 */}
            {selectedSession.status === 'open' && (
              <div className="p-4 border-t bg-white">
                <div className="flex gap-2">
                  <Input
                    placeholder="输入回复消息..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        sendSupportMessage();
                      }
                    }}
                    disabled={isLoading}
                  />
                  <Button
                    onClick={sendSupportMessage}
                    disabled={!newMessage.trim() || isLoading}
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gray-50">
            <div className="text-center">
              <MessageCircle className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                选择一个会话
              </h3>
              <p className="text-gray-600">
                从左侧列表中选择一个客服会话开始回复
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
