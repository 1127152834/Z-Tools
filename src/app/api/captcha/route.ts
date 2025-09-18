import crypto from 'crypto';
import { type NextRequest, NextResponse } from 'next/server';

// 简单的验证码数据结构
interface CaptchaData {
  answer: string;
  expiresAt: number;
}

// 内存存储验证码（生产环境建议使用 Redis）
const captchaStore = new Map<string, CaptchaData>();

// 清理过期验证码
const cleanExpiredCaptchas = () => {
  const now = Date.now();
  for (const [key, data] of captchaStore.entries()) {
    if (data.expiresAt < now) {
      captchaStore.delete(key);
    }
  }
};

// 定期清理过期验证码
setInterval(cleanExpiredCaptchas, 60000); // 每分钟清理一次

// 生成数学运算验证码
const generateMathCaptcha = () => {
  const operations = ['+', '-', '*'];
  const operation = operations[Math.floor(Math.random() * operations.length)];

  let num1: number, num2: number, answer: number, question: string;

  switch (operation) {
    case '+':
      num1 = Math.floor(Math.random() * 50) + 1;
      num2 = Math.floor(Math.random() * 50) + 1;
      answer = num1 + num2;
      question = `${num1} + ${num2} = ?`;
      break;
    case '-':
      num1 = Math.floor(Math.random() * 50) + 10;
      num2 = Math.floor(Math.random() * (num1 - 1)) + 1;
      answer = num1 - num2;
      question = `${num1} - ${num2} = ?`;
      break;
    case '*':
      num1 = Math.floor(Math.random() * 9) + 1;
      num2 = Math.floor(Math.random() * 9) + 1;
      answer = num1 * num2;
      question = `${num1} × ${num2} = ?`;
      break;
    default:
      num1 = Math.floor(Math.random() * 10) + 1;
      num2 = Math.floor(Math.random() * 10) + 1;
      answer = num1 + num2;
      question = `${num1} + ${num2} = ?`;
  }

  return { question, answer: answer.toString() };
};

// 生成简单文字验证码
const generateTextCaptcha = () => {
  const questions = [
    { question: '一加一等于多少？', answer: '2' },
    { question: '中国的首都是哪里？', answer: '北京' },
    { question: '一周有几天？', answer: '7' },
    { question: '一年有几个月？', answer: '12' },
    { question: '太阳从哪个方向升起？', answer: '东' },
    { question: '地球是什么形状？', answer: '圆形' },
    { question: '水的沸点是多少度？', answer: '100' },
    { question: '中国有多少个省级行政区？', answer: '34' },
  ];

  return questions[Math.floor(Math.random() * questions.length)];
};

// 生成验证码
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'math'; // math 或 text

    // 生成验证码ID
    const captchaId = crypto.randomUUID();

    // 根据类型生成验证码
    let captchaData;
    if (type === 'text') {
      captchaData = generateTextCaptcha();
    } else {
      captchaData = generateMathCaptcha();
    }

    // 存储验证码答案（5分钟过期）
    captchaStore.set(captchaId, {
      answer: captchaData.answer.toLowerCase().trim(),
      expiresAt: Date.now() + 5 * 60 * 1000, // 5分钟过期
    });

    return NextResponse.json({
      success: true,
      captchaId,
      question: captchaData.question,
    });
  } catch (error) {
    console.error('Failed to generate captcha:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to generate captcha' },
      { status: 500 }
    );
  }
}

// 验证验证码
export async function POST(request: NextRequest) {
  try {
    const { captchaId, answer } = await request.json();

    console.log('验证码验证请求:', { captchaId, answer, type: typeof answer });

    if (!captchaId || !answer) {
      console.log('Missing captcha ID or answer');
      return NextResponse.json(
        { success: false, error: 'Missing captcha ID or answer' },
        { status: 400 }
      );
    }

    // 检查验证码是否存在
    const captchaData = captchaStore.get(captchaId);
    if (!captchaData) {
      console.log('Invalid or expired captcha, captchaId:', captchaId);
      return NextResponse.json(
        { success: false, error: 'Invalid or expired captcha' },
        { status: 400 }
      );
    }

    // 检查是否过期
    if (captchaData.expiresAt < Date.now()) {
      console.log('Captcha expired, captchaId:', captchaId);
      captchaStore.delete(captchaId);
      return NextResponse.json(
        { success: false, error: 'Captcha expired' },
        { status: 400 }
      );
    }

    // 验证答案 - 标准化比较
    const userAnswer = answer.toString().trim();
    const correctAnswer = captchaData.answer.toString().trim();
    const isValid = userAnswer === correctAnswer;

    console.log('答案验证:', { userAnswer, correctAnswer, isValid });

    // 验证成功后删除验证码（一次性使用）
    if (isValid) {
      captchaStore.delete(captchaId);
    }

    return NextResponse.json({
      success: isValid,
      message: isValid ? 'Captcha verified successfully' : 'Incorrect answer',
    });
  } catch (error) {
    console.error('Failed to verify captcha:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to verify captcha' },
      { status: 500 }
    );
  }
}
