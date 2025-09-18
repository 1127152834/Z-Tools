'use client';

import Script from 'next/script';

/**
 * 百度统计 (Baidu Analytics)
 *
 * 百度统计是国内最主流的免费网站统计分析工具
 *
 * 官网: https://tongji.baidu.com/
 * 文档: https://tongji.baidu.com/web/help/article?id=174&type=0
 */
export function BaiduAnalytics() {
  if (process.env.NODE_ENV !== 'production') {
    return null;
  }

  const analyticsId = process.env.NEXT_PUBLIC_BAIDU_ANALYTICS_ID;
  if (!analyticsId) {
    return null;
  }

  return (
    <>
      <Script
        id="baidu-analytics"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            var _hmt = _hmt || [];
            (function() {
              var hm = document.createElement("script");
              hm.src = "https://hm.baidu.com/hm.js?${analyticsId}";
              var s = document.getElementsByTagName("script")[0];
              s.parentNode.insertBefore(hm, s);
            })();
          `,
        }}
      />
    </>
  );
}
