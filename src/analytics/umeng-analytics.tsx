'use client';

import Script from 'next/script';

/**
 * 友盟统计 (Umeng Analytics)
 *
 * 友盟统计是阿里巴巴旗下的专业数据统计分析平台
 * 提供网站、APP、小程序等多端数据统计分析服务
 *
 * 官网: https://www.umeng.com/
 * 文档: https://developer.umeng.com/docs/147615/detail/25583
 */
export function UmengAnalytics() {
  if (process.env.NODE_ENV !== 'production') {
    return null;
  }

  const appKey = process.env.NEXT_PUBLIC_UMENG_APP_KEY;
  if (!appKey) {
    return null;
  }

  return (
    <>
      <Script
        id="umeng-analytics"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            var cnzz_protocol = (("https:" == document.location.protocol) ? "https://" : "http://");
            document.write(unescape("%3Cspan id='cnzz_stat_icon_${appKey}'%3E%3C/span%3E%3Cscript src='" + cnzz_protocol + "s4.cnzz.com/z_stat.php%3Fid%3D${appKey}' type='text/javascript'%3E%3C/script%3E"));
          `,
        }}
      />
    </>
  );
}
