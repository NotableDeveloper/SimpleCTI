const { defineConfig } = require('@vue/cli-service')
module.exports = defineConfig({
  transpileDependencies: true,
  devServer: {
    allowedHosts: 'all',
    proxy: {
      '/api': {
        target: process.env.API_PROXY_TARGET || 'http://localhost:8090',
        changeOrigin: true
      },
      '/originate': {
        target: process.env.API_PROXY_TARGET || 'http://localhost:8090',
        changeOrigin: true
      }
    }
  }
})