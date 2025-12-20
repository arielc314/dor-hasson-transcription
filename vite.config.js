import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'
import { fileURLToPath } from 'url'

const __dirname = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  plugins: [vue()],
  base: process.env.NODE_ENV === 'production' && process.env.GITHUB_PAGES === 'true' 
    ? '/dor-hasson-transcription/' 
    : '/',
  resolve: {
    alias: {
      'jsmediatags': 'jsmediatags/build2/jsmediatags.js',
      'react-native-fs': resolve(__dirname, 'src/utils/react-native-fs-stub.js')
    }
  },
  optimizeDeps: {
    include: ['jsmediatags']
  }
})

