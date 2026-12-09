/** @type {import('next').NextConfig} */
const nextConfig = {
  // Disable strict mode in development to prevent double initialization of providers
  // (React strict mode causes components to mount/unmount twice in dev for detecting bugs)
  reactStrictMode: false,
  
  webpack: (config, context) => {
    config.resolve.fallback = { fs: false, net: false, tls: false };
    config.externals.push('pino-pretty', 'lokijs', 'encoding');
    
    // Ignore React Native dependencies that are not needed in browser
    config.plugins.push(
      new context.webpack.IgnorePlugin({
        resourceRegExp: /^@react-native-async-storage\/async-storage$/,
      })
    );
    
    return config;
  },
};

module.exports = nextConfig;