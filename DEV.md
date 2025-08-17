# Development Guide

## 🚀 Quick Start with Hot Reloading

Birb Code Chat now uses **Vite** for lightning-fast development with hot reloading!

### Development Commands

```bash
# Start both backend server and Vite dev server with hot reloading
npm run dev:full

# Or run them separately:
npm run server    # Backend server on port 3001
npm run dev       # Vite dev server on port 5173
```

### What This Gives You

✅ **Hot Reloading**: Changes to HTML, CSS, and JavaScript files automatically refresh the browser  
✅ **Fast Development**: Vite's instant server start and lightning-fast HMR  
✅ **Proxy Setup**: API calls automatically proxy to the backend server  
✅ **WebSocket Support**: Socket.IO connections work seamlessly  
✅ **Modern Build**: ES modules and optimized development experience  

### Development URLs

- **Frontend (Vite)**: http://localhost:5173
- **Backend API**: http://localhost:3001
- **API Proxy**: http://localhost:5173/api (proxies to backend)

### File Structure for Development

```
birb_code_chat/
├── public/           # Vite serves from here
│   ├── index.html    # Main HTML file
│   ├── styles.css    # CSS (hot reloaded)
│   └── app.js        # JavaScript (hot reloaded)
├── server.js         # Backend server
├── vite.config.js    # Vite configuration
└── package.json      # Scripts and dependencies
```

### Hot Reloading Features

- **CSS Changes**: Instantly applied without page refresh
- **JavaScript Changes**: Module hot replacement
- **HTML Changes**: Full page reload (rarely needed)
- **Backend Changes**: Requires server restart (use nodemon if needed)

### Production Build

```bash
# Build for production
npm run build

# Preview production build
npm run preview
```

### Troubleshooting

**Port Conflicts**: If port 5173 is in use, Vite will automatically try the next available port.

**API Proxy Issues**: Make sure the backend server is running on port 3001.

**Socket.IO Issues**: The proxy configuration handles WebSocket connections automatically.

### Development Tips

1. **Keep both servers running**: Use `npm run dev:full` for the best experience
2. **Check the console**: Vite provides helpful error messages
3. **Use browser dev tools**: Network tab shows proxied requests
4. **Hot reloading works for**: CSS, JavaScript, and most frontend changes
5. **Backend changes**: Still require server restart (consider adding nodemon)

### Adding Nodemon for Backend Hot Reloading

If you want backend hot reloading too, you can modify the server script:

```json
{
  "scripts": {
    "server": "PORT=3001 nodemon server.js"
  }
}
```

This will restart the backend server when you make changes to server-side files.
