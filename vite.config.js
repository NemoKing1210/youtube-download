import { defineConfig } from 'vite';
import monkey from 'vite-plugin-monkey';

import { VERSION } from './src/core/constants.js';

export default defineConfig({
  plugins: [
    monkey({
      entry: 'src/main.js',
      userscript: {
        name: 'YouTube Download',
        namespace: 'https://github.com/NemoKing1210/youtube-download',
        version: VERSION,
        description:
          'Download the current video frame, the thumbnail and the video (up to 720p) on YouTube and Shorts',
        author: 'NemoKing1210',
        license: 'MIT',
        // Stable CDN copy of YouTube's own favicon (144x144 PNG).
        icon: 'https://www.gstatic.com/youtube/img/branding/favicon/favicon_144x144.png',
        // v1 targets the desktop player (watch, live, Shorts). The mobile web
        // player uses a different control bar and is not supported yet.
        match: ['https://www.youtube.com/*'],
        grant: ['GM_xmlhttpRequest', 'GM_download', 'GM_setClipboard', 'unsafeWindow'],
        connect: [
          'youtube.com',
          '*.youtube.com',
          'googlevideo.com',
          '*.googlevideo.com',
          'ytimg.com',
          '*.ytimg.com',
        ],
        'run-at': 'document-start',
        noframes: true,
        updateURL:
          'https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.meta.js',
        downloadURL:
          'https://raw.githubusercontent.com/NemoKing1210/youtube-download/main/youtube-download.user.js',
      },
      build: {
        fileName: 'youtube-download.user.js',
        metaFileName: true,
      },
    }),
  ],
  build: {
    minify: 'terser',
    terserOptions: {
      compress: { passes: 2 },
      format: { comments: false },
    },
  },
});
