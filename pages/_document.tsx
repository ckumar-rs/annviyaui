import { Html, Head, Main, NextScript } from 'next/document';

const rawApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
const apiOrigin = rawApiUrl.replace(/\/+$/, '').replace(/\/api$/, '');

export default function Document() {
  return (
    <Html lang="en-IN">
      <Head>
        {/* Preconnect to external domains for performance */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://res.cloudinary.com" />
        
        {/* DNS Prefetch */}
        <link rel="dns-prefetch" href="https://api.stripe.com" />
        <link rel="dns-prefetch" href={apiOrigin} />
        
        {/* Favicon */}
        <link rel="icon" type="image/png" sizes="64x64" href="/favicon-64.png" />
        <link rel="icon" type="image/x-icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon-180.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-64.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-64.png" />
        
        {/* Manifest */}
        <link rel="manifest" href="/manifest.json" />
        
        {/* Theme Color */}
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&family=Syne:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <meta name="theme-color" content="#1A4334" />
        <meta name="msapplication-TileColor" content="#1A4334" />
      </Head>
      <body>
        {/* One-time clear of production PWA cache on localhost (stale sw.js breaks Next dev HMR). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var k='tm_dev_sw_cleared';if(sessionStorage.getItem(k))return;var h=location.hostname;if(h!=='localhost'&&h!=='127.0.0.1')return;if(!('serviceWorker'in navigator))return;navigator.serviceWorker.getRegistrations().then(function(regs){if(!regs.length)return;Promise.all(regs.map(function(r){return r.unregister();})).then(function(){var p=Promise.resolve();if('caches'in window){p=caches.keys().then(function(keys){return Promise.all(keys.map(function(key){return caches.delete(key);}));});}return p;}).then(function(){sessionStorage.setItem(k,'1');location.reload();});});}catch(e){}})();`,
          }}
        />
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}

