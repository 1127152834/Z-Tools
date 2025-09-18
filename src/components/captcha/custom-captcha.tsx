'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { RefreshCw, Shield } from 'lucide-react';
import { forwardRef, useEffect, useImperativeHandle, useState } from 'react';

interface CustomCaptchaProps {
  onVerify: (
    isValid: boolean,
    captchaData?: { captchaId: string; answer: string }
  ) => void;
  disabled?: boolean;
  type?: 'math' | 'text';
  className?: string;
}

interface CustomCaptchaRef {
  reset: () => void;
}

const CustomCaptcha = forwardRef<CustomCaptchaRef, CustomCaptchaProps>(
  ({ onVerify, disabled = false, type = 'math', className }, ref) => {
    const [captchaId, setCaptchaId] = useState<string>('');
    const [question, setQuestion] = useState<string>('');
    const [answer, setAnswer] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isVerifying, setIsVerifying] = useState<boolean>(false);
    const [error, setError] = useState<string>('');
    const [isVerified, setIsVerified] = useState<boolean>(false);

    // Reset function
    const resetCaptcha = () => {
      setAnswer('');
      setIsVerified(false);
      setError('');
      onVerify(false); // Notify parent of reset
      generateCaptcha(); // Generate new captcha
    };

    // Expose reset method to parent
    useImperativeHandle(ref, () => ({
      reset: resetCaptcha,
    }));

    // 生成验证码
    const generateCaptcha = async () => {
      setIsLoading(true);
      setError('');
      setAnswer('');
      setIsVerified(false);

      try {
        const response = await fetch(`/api/captcha?type=${type}`);
        const data = await response.json();

        if (data.success) {
          setCaptchaId(data.captchaId);
          setQuestion(data.question);
        } else {
          setError('获取验证码失败，请重试');
        }
      } catch (error) {
        console.error('Failed to generate captcha:', error);
        setError('网络错误，请重试');
      } finally {
        setIsLoading(false);
      }
    };

    // 验证答案
    const verifyAnswer = async () => {
      if (!answer.trim() || !captchaId) return;

      setIsVerifying(true);
      setError('');

      try {
        const response = await fetch('/api/captcha', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            captchaId,
            answer: answer.trim(),
          }),
        });

        const data = await response.json();

        if (data.success) {
          setIsVerified(true);
          onVerify(true, { captchaId, answer: answer.trim() });
        } else {
          setError(data.message || '验证失败，请重试');
          onVerify(false);
          // 验证失败后重新生成验证码
          setTimeout(() => {
            generateCaptcha();
          }, 1000);
        }
      } catch (error) {
        console.error('Failed to verify captcha:', error);
        setError('验证失败，请重试');
        onVerify(false);
      } finally {
        setIsVerifying(false);
      }
    };

    // 处理回车键
    const handleKeyPress = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && answer.trim() && !isVerifying) {
        verifyAnswer();
      }
    };

    // 组件挂载时生成验证码
    useEffect(() => {
      generateCaptcha();
    }, [type]);

    return (
      <Card className={cn('w-full max-w-sm', className)}>
        <CardContent className="p-4">
          <div className="space-y-3">
            {/* 验证码标题 */}
            <div className="flex items-center gap-2 text-sm font-medium">
              <Shield className="w-4 h-4" />
              <span>安全验证</span>
              {isVerified && (
                <span className="text-green-600 text-xs">✓ 验证成功</span>
              )}
            </div>

            {/* 验证码问题 */}
            <div className="p-3 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  {isLoading ? (
                    <div className="flex items-center gap-2 text-gray-500">
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>正在生成验证码...</span>
                    </div>
                  ) : (
                    <p className="text-sm font-medium text-gray-700">
                      {question}
                    </p>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={generateCaptcha}
                  disabled={isLoading || isVerifying || disabled}
                  className="p-1 h-auto"
                >
                  <RefreshCw
                    className={cn('w-4 h-4', isLoading && 'animate-spin')}
                  />
                </Button>
              </div>
            </div>

            {/* 答案输入 */}
            <div className="space-y-2">
              <Label htmlFor="captcha-answer" className="text-sm">
                请输入答案
              </Label>
              <div className="flex gap-2">
                <Input
                  id="captcha-answer"
                  type="text"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="请输入答案"
                  disabled={isLoading || isVerifying || disabled || isVerified}
                  className="flex-1"
                />
                <Button
                  onClick={verifyAnswer}
                  disabled={
                    !answer.trim() ||
                    isLoading ||
                    isVerifying ||
                    disabled ||
                    isVerified
                  }
                  size="sm"
                >
                  {isVerifying ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    '验证'
                  )}
                </Button>
              </div>
            </div>

            {/* 错误信息 */}
            {error && (
              <p className="text-sm text-red-600 bg-red-50 p-2 rounded border">
                {error}
              </p>
            )}

            {/* 提示信息 */}
            <p className="text-xs text-gray-500">
              {type === 'math' ? '请计算数学题并输入答案' : '请回答问题'}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }
);

CustomCaptcha.displayName = 'CustomCaptcha';

export default CustomCaptcha;