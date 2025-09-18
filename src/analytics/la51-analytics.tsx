'use client';

import Script from 'next/script';

/**
 * 51LA统计 (51LA Analytics)
 *
 * 51LA是中国最早的网站流量统计工具之一
 * 提供网站访问统计、来源分析、行为分析等功能
 *
 * 官网: https://www.51.la/
 * 文档: https://www.51.la/help/
 */
export function LA51Analytics() {
  if (process.env.NODE_ENV !== 'production') {
    return null;
  }

  const siteId = process.env.NEXT_PUBLIC_51LA_SITE_ID;
  if (!siteId) {
    return null;
  }

  return (
    <>
      <Script
        id="la51-analytics"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            !function(p){"use strict";!function(t){var s=window,e=document,i=p,c="".concat("https:"===e.location.protocol?"https://":"http://","sdk.51.la/js-sdk-pro.min.js"),n=e.createElement("script"),r=e.getElementsByTagName("script")[0];n.type="text/javascript",n.setAttribute("charset","UTF-8"),n.async=!0,n.src=c,n.id="LA_COLLECT",i.d=n;var o=function(){s.LA.event&&s.LA.event.apply(this,arguments)},a=function(){s.LA.track&&s.LA.track.apply(this,arguments)};for(var l in s.LA={init:function(){for(var t,e=s.LA.initPosition={lat:void 0,lng:void 0},i=0;i<2;i++){var n=a||o;s.LA[n?"track":"event"]=function(){return(n||function(){}).apply(this,arguments)}}t=s.LA.config},config:{id:"${siteId}",ck:"${siteId}"}}){s.LA[l]=s.LA[l]}r.parentNode.insertBefore(n,r)}()}({});
          `,
        }}
      />
    </>
  );
}
