// Environment configuration
const config = {
  // Development settings
  development: {
    socketUrl: 'http://localhost:3001',
    apiBaseUrl: '/api', // Uses Vite proxy
    socketPath: '/socket.io'
  },
  // Production settings
  production: {
    socketUrl: '', // Relative URL - same domain as the app
    apiBaseUrl: '/api',
    socketPath: '/socket.io'
  }
};

// Get current environment
const env = import.meta.env.MODE || 'development';

// Export current environment config
export default config[env] || config.development;

// Export environment helpers
export const isDevelopment = env === 'development';
export const isProduction = env === 'production';
