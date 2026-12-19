import { defineConfig, type ProxyOptions } from 'vite';
import react from '@vitejs/plugin-react';
import { HttpsProxyAgent } from 'https-proxy-agent';

// 브라우저 개발 중에는 CORS 때문에 사이트를 직접 읽을 수 없어 /site 경로로 프록시한다.
// 회사망 등에서 HTTPS_PROXY가 설정돼 있으면 그 프록시를 거친다.
const upstream = process.env.HTTPS_PROXY || process.env.https_proxy;
const siteProxy: Record<string, ProxyOptions> = {
  '/site': {
    target: 'https://www.jacf.or.kr',
    changeOrigin: true,
    rewrite: (p) => p.replace(/^\/site/, ''),
    ...(upstream ? { agent: new HttpsProxyAgent(upstream) } : {}),
  },
};

export default defineConfig({
  plugins: [react()],
  base: './',
  server: { host: true, proxy: siteProxy },
  preview: { proxy: siteProxy },
});
