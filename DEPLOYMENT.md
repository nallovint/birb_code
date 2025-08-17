# Deployment Guide

## Development Mode

### Setup
1. **Start the backend server:**
   ```bash
   $env:PORT=3000; node server.js
   ```

2. **Start the frontend dev server:**
   ```bash
   npm run dev
   ```

### How it works:
- Frontend runs on `http://localhost:5173` (Vite dev server)
- Backend runs on `http://localhost:3000` (Express server)
- Vite proxy forwards `/api` and `/socket.io` requests to backend
- Socket.IO client loads from backend server directly

## Production Mode

### Build Process
1. **Build the frontend:**
   ```bash
   npm run build
   ```

2. **Set environment variables:**
   ```bash
   export NODE_ENV=production
   export PORT=3000  # or your preferred port
   ```

3. **Start the server:**
   ```bash
   node server.js
   ```

### How it works:
- Single server serves both frontend and backend
- Frontend static files served from `/dist` directory
- API endpoints available at `/api/*`
- Socket.IO available at `/socket.io/*`
- All routes fall back to `index.html` for SPA routing

## Environment Configuration

The application automatically detects the environment:

### Development
- Socket.IO connects to `http://localhost:3000`
- API calls use Vite proxy to backend
- Hot reload and dev tools available

### Production
- Socket.IO connects to same domain (relative URL)
- API calls go directly to server
- Static file serving optimized
- SPA routing handled by catch-all route

## Key Files

- `src/config.js` - Environment-specific configuration
- `server.js` - Express server with production static serving
- `vite.config.js` - Development proxy configuration
- `src/index.html` - Socket.IO client loading

## Troubleshooting

### Common Issues:

1. **Port conflicts:** Make sure port 3000 is available
2. **CORS errors:** Development proxy handles this automatically
3. **Socket.IO connection fails:** Check if backend is running
4. **Build errors:** Ensure all dependencies are installed

### Production Checklist:
- [ ] `NODE_ENV=production` set
- [ ] Frontend built with `npm run build`
- [ ] `dist` directory exists and contains built files
- [ ] Server can access `dist` directory
- [ ] All environment variables configured
