import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'kr.or.jacf.app',
  appName: '정선아리랑문화재단',
  webDir: 'dist',
  android: { allowMixedContent: false },
  plugins: {
    // 네이티브 앱에서는 CapacitorHttp가 요청을 처리하므로 CORS 제약 없이 사이트 HTML을 읽을 수 있다.
    CapacitorHttp: { enabled: false },
    SplashScreen: { launchShowDuration: 800, backgroundColor: '#0d1f39' },
  },
};

export default config;
