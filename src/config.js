// Environment configuration
const config = {
  // Development settings
  development: {
    socketUrl: 'http://localhost:3001',
    apiBaseUrl: '/api', 
    socketPath: '/socket.io'
  },
  // Production settings
  production: {
    socketUrl: '', 
    apiBaseUrl: '/api',
    socketPath: '/socket.io'
  }
};
const env = import.meta.env.MODE || 'development';

export default config[env] || config.development;

export const isDevelopment = env === 'development';
export const isProduction = env === 'production';
