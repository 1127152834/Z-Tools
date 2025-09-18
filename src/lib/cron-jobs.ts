import { distributeCreditsToAllUsers } from '@/credits/distribute';
import cron from 'node-cron';

/**
 * Internal cron job system - replaces external cron services
 * Uses node-cron for scheduling tasks within the application
 */

// Initialize all cron jobs
export function initializeCronJobs() {
  console.log('🕐 Initializing internal cron jobs...');

  // 每日分发积分 - 每天凌晨 2 点执行
  cron.schedule(
    '0 2 * * *',
    async () => {
      console.log('🎁 Running daily credit distribution...');
      try {
        const { usersCount, processedCount, errorCount } =
          await distributeCreditsToAllUsers();
        console.log(
          `✅ Credit distribution completed: users=${usersCount}, processed=${processedCount}, errors=${errorCount}`
        );
      } catch (error) {
        console.error('❌ Credit distribution failed:', error);
      }
    },
    {
      timezone: 'Asia/Shanghai', // 使用中国时区
    }
  );

  // 清理过期数据 - 每天凌晨 3 点执行
  cron.schedule(
    '0 3 * * *',
    async () => {
      console.log('🧹 Running data cleanup...');
      try {
        await cleanupExpiredData();
        console.log('✅ Data cleanup completed');
      } catch (error) {
        console.error('❌ Data cleanup failed:', error);
      }
    },
    {
      timezone: 'Asia/Shanghai',
    }
  );

  // 数据库统计 - 每周日凌晨 4 点执行
  cron.schedule(
    '0 4 * * 0',
    async () => {
      console.log('📊 Running weekly statistics...');
      try {
        await generateWeeklyStats();
        console.log('✅ Weekly statistics completed');
      } catch (error) {
        console.error('❌ Weekly statistics failed:', error);
      }
    },
    {
      timezone: 'Asia/Shanghai',
    }
  );

  console.log('✅ All cron jobs initialized successfully');
}

// 清理过期数据
async function cleanupExpiredData() {
  // 这里可以添加清理过期验证码、会话等逻辑
  console.log('Cleaning up expired captcha data...');
  // 清理内存中的过期验证码数据已经在 API 中自动处理

  // 清理过期的客服会话（可选）
  // 清理过期的用户会话等

  return true;
}

// 生成周统计数据
async function generateWeeklyStats() {
  // 这里可以添加统计用户活跃度、支付数据等逻辑
  console.log('Generating weekly statistics...');

  // 示例：统计本周新用户数量
  // 示例：统计本周支付情况
  // 示例：统计本周客服会话数量

  return true;
}

// 手动执行所有定时任务（用于测试）
export async function runAllCronJobsManually() {
  console.log('🔧 Running all cron jobs manually for testing...');

  try {
    console.log('Running credit distribution...');
    const creditResult = await distributeCreditsToAllUsers();
    console.log('Credit distribution result:', creditResult);

    console.log('Running data cleanup...');
    await cleanupExpiredData();

    console.log('Running weekly statistics...');
    await generateWeeklyStats();

    console.log('✅ All manual cron jobs completed');
  } catch (error) {
    console.error('❌ Manual cron jobs failed:', error);
    throw error;
  }
}
