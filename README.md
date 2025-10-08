# Excel Download System with BullMQ & Real-time Updates

A production-ready system for generating and downloading Excel files with real-time progress updates using BullMQ, Socket.IO, and React.

![Status](https://img.shields.io/badge/status-active-success.svg)
![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen.svg)
![License](https://img.shields.io/badge/license-MIT-blue.svg)

## 🌟 Features

- ✅ **Background Job Processing** - Uses BullMQ for reliable queue management
- ✅ **Real-time Updates** - Socket.IO provides live progress updates (0% → 100%)
- ✅ **Excel Generation** - Creates Excel files from JSON data using SheetJS
- ✅ **Modern React UI** - Built with Vite for fast development
- ✅ **Auto-scrolling Logs** - Real-time debug logs with chronological ordering
- ✅ **No Page Refresh** - Smooth download experience without navigation
- ✅ **Retry Logic** - Automatic job retries on failure
- ✅ **Scalable** - Can handle multiple concurrent requests

## 📋 Table of Contents

- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Project Structure](#project-structure)
- [Usage](#usage)
- [API Endpoints](#api-endpoints)
- [Configuration](#configuration)
- [Development](#development)
- [Production Deployment](#production-deployment)
- [Troubleshooting](#troubleshooting)

## 🏗️ Architecture

```
┌─────────────┐      HTTP POST      ┌─────────────┐
│             │ ──────────────────> │             │
│   React     │                     │   Express   │
│   Client    │ <────────────────── │   Server    │
│             │   Socket.IO Events  │             │
└─────────────┘                     └──────┬──────┘
                                           │
                                           │ Add Job
                                           ▼
                                    ┌─────────────┐
                                    │    Redis    │
                                    │    Queue    │
                                    └──────┬──────┘
                                           │
                                           │ Process Job
                                           ▼
                                    ┌─────────────┐
                                    │   BullMQ    │
                                    │   Worker    │
                                    └──────┬──────┘
                                           │
                                           │ Emit Progress
                                           ▼
                                    ┌─────────────┐
                                    │   Socket    │
                                    │     .IO     │
                                    └─────────────┘
```

### Flow

1. User clicks "Generate Excel" button
2. React app sends POST request to Express server
3. Server adds job to BullMQ queue (instant response)
4. Worker picks up job from Redis queue
5. Worker generates Excel file and emits progress via Socket.IO
6. React app displays real-time progress updates
7. When complete, download button appears
8. User clicks download → file downloads without page refresh

## 🔧 Prerequisites

- **Node.js** >= 18.0.0
- **Redis** >= 6.0.0
- **npm** or **yarn**

### Install Redis

**macOS (Homebrew):**
```bash
# Install Redis
brew install redis

# Start Redis as a background service (runs automatically on startup)
brew services start redis

# Or run Redis temporarily (stops when terminal closes)
redis-server
```

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install redis-server
sudo systemctl start redis
sudo systemctl enable redis  # Start on boot
```

**Windows:**
```bash
# Use Docker
docker run -d -p 6379:6379 redis
```

**Verify Redis is running:**
```bash
redis-cli ping
# Should return: PONG

# Check Redis service status on Mac
brew services list | grep redis
# Should show: redis started
```

## 📦 Installation

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/bullmq-excel-download.git
cd bullmq-excel-download
```

### 2. Install Server Dependencies

```bash
cd server
npm install
```

### 3. Install Client Dependencies

```bash
cd ../client
npm install
```

## 📁 Project Structure

```
bullmq-excel-download/
├── server/                    # Backend (Express + BullMQ)
│   ├── server.js             # Main server + BullMQ worker
│   ├── queue.js              # BullMQ queue configuration
│   ├── socketManager.js      # Socket.IO manager (optional)
│   ├── package.json          # Backend dependencies
│   └── downloads/            # Generated Excel files (auto-created)
│
├── client/                    # Frontend (React + Vite)
│   ├── src/
│   │   ├── App.jsx          # Main React component
│   │   ├── App.css          # Component styles
│   │   ├── main.jsx         # Entry point
│   │   └── index.css        # Global styles
│   ├── public/
│   │   └── vite.svg         # Assets
│   ├── package.json         # Frontend dependencies
│   ├── vite.config.js       # Vite configuration
│   └── index.html           # HTML template
│
└── README.md                 # This file
```

## 🚀 Usage

### Development Mode

**Start Backend Server:**

Since Redis runs as a background service on Mac (via `brew services start redis`), you only need to start the backend server:

```bash
cd server
npm start
```

Output:
```
🚀 Server running on http://localhost:3000
📊 Worker ready to process jobs
🔌 Socket.IO ready for connections
Worker initialized and waiting for jobs...
```

**Start Frontend:**

In a new terminal:

```bash
cd client
npm run dev
```

Output:
```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

Open your browser to: **http://localhost:5173**

### How to Use

1. **Open the app** in your browser (http://localhost:5173)
2. **Click "Generate Excel"** button
3. Watch the **real-time progress bar** (0% → 30% → 60% → 100%)
4. When complete, **click "📥 Download Your Excel File"** button
5. File downloads to your Downloads folder
6. Generate again anytime!

## 🔌 API Endpoints

### POST `/api/generate-excel`

Generate an Excel file and add job to queue.

**Request:**
```json
{
  "userId": "user123",
  "filters": {}
}
```

**Response:**
```json
{
  "success": true,
  "message": "Excel generation started",
  "jobId": "65"
}
```

### GET `/api/download/:fileName`

Download the generated Excel file.

**Example:**
```
GET http://localhost:3000/api/download/report_user123_1759941020433.xlsx
```

## ⚙️ Configuration

### Backend Configuration

**`server/server.js`** - Default configuration works out of the box:

```javascript
const PORT = 3000;  // Server port

const connection = {
  host: 'localhost',  // Redis host
  port: 6379,         // Redis port
};
```

**To change ports or Redis connection:**
```javascript
// In server/server.js
const PORT = process.env.PORT || 3000;

const connection = {
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
};
```

Then run with environment variables:
```bash
PORT=3001 REDIS_HOST=localhost npm start
```

### Frontend Configuration

**`client/src/App.jsx`** - Update these constants:

```javascript
const SERVER_URL = 'http://localhost:3000';
const USER_ID = 'user123'; // Replace with actual user ID from auth
```

For production, update `SERVER_URL` to your production API URL.

## 🛠️ Development

### Backend Scripts

```bash
cd server
npm start       # Start server
npm run dev     # Start with nodemon (auto-reload)
```

**`server/package.json` scripts:**
```json
{
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  }
}
```

### Frontend Scripts

```bash
cd client
npm run dev         # Start Vite dev server
npm run build       # Build for production
npm run preview     # Preview production build
npm run lint        # Run ESLint
```

### Customize Excel Data

Edit the data in `server/server.js`:

```javascript
// Inside /api/generate-excel endpoint
const data = [
  { id: 1, name: 'John Doe', email: 'john@example.com', amount: 1000 },
  { id: 2, name: 'Jane Smith', email: 'jane@example.com', amount: 1500 },
  // Add more rows or fetch from database
];
```

### Add More Progress Steps

```javascript
// In server/server.js worker function
await job.updateProgress(25);
emitToUser(userId, 'excel:progress', {
  jobId: job.id,
  progress: 25,
  message: 'Fetching data from database...',
});
```

## 🚢 Production Deployment

### Backend Deployment

1. **Start Redis as a service:**
```bash
# macOS
brew services start redis

# Linux
sudo systemctl start redis
sudo systemctl enable redis
```

2. **Deploy with PM2:**
```bash
npm install -g pm2
cd server
pm2 start server.js --name excel-server
pm2 save
pm2 startup
```

3. **Configure for production:**

If needed, you can use environment variables:
```bash
# Set environment variables
pm2 start server.js --name excel-server \
  --env production \
  -e PORT=3000 \
  -e REDIS_HOST=localhost \
  -e REDIS_PORT=6379

# Or export them
export PORT=3000
export REDIS_HOST=localhost
pm2 start server.js --name excel-server
```

### Frontend Deployment

1. **Build the React app:**
```bash
cd client
npm run build
```

2. **Update API URL for production:**

Edit `client/src/App.jsx` before building:
```javascript
// For development
const SERVER_URL = 'http://localhost:3000';

// For production - update to your production API URL
const SERVER_URL = 'https://api.yourdomain.com';
```

3. **Deploy the `dist/` folder:**
```bash
# Option 1: Serve with Nginx
cp -r dist/* /var/www/html/

# Option 2: Use Vercel
vercel --prod

# Option 3: Use Netlify
netlify deploy --prod --dir=dist
```

### Docker Deployment

**`server/Dockerfile`:**
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
```

**`docker-compose.yml` (root directory):**
```yaml
version: '3.8'
services:
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis-data:/data
  
  backend:
    build: ./server
    ports:
      - "3000:3000"
    depends_on:
      - redis
    environment:
      - REDIS_HOST=redis
      - PORT=3000
    volumes:
      - ./server/downloads:/app/downloads

  frontend:
    build: ./client
    ports:
      - "5173:80"
    depends_on:
      - backend

volumes:
  redis-data:
```

**Run with Docker:**
```bash
docker-compose up -d
```

## 🐛 Troubleshooting

### Redis Connection Error

**Error:** `ECONNREFUSED 127.0.0.1:6379`

**Solution:**

Redis is not running. Start it:

```bash
# On macOS
brew services start redis

# Verify it's running
redis-cli ping
# Should return: PONG

# Check service status
brew services list | grep redis
# Should show: redis started

# If brew services doesn't work, run manually:
redis-server
```

**Common Redis issues on Mac:**
```bash
# Redis installed but not running
brew services restart redis

# Check if Redis is listening
lsof -i :6379

# If another process is using port 6379
lsof -ti:6379 | xargs kill -9
brew services start redis
```

### Port Already in Use

**Error:** `EADDRINUSE: address already in use :::3000`

**Solution:**
```bash
# Find and kill process
lsof -ti:3000 | xargs kill -9

# Or use different port
cd server
PORT=3001 npm start
```

### Socket.IO Connection Failed

**Error:** `✗ Connection error: ...`

**Solution:**
- Check if backend server is running on port 3000
- Verify CORS settings in `server/server.js`
- Check firewall settings
- Update `SERVER_URL` in `client/src/App.jsx`

### Download Not Working

**Solution:**
- Open browser console (F12) for errors
- Verify file exists in `server/downloads/` folder
- Check file permissions: `chmod 644 server/downloads/*`
- Clear browser cache (Ctrl+Shift+R / Cmd+Shift+R)

### Jobs Not Processing

**Solution:**
```bash
# Check Redis queue
redis-cli
> KEYS *
> LLEN bull:excel-download:wait

# Clear stuck jobs
> DEL bull:excel-download:wait

# Restart worker
cd server
npm start
```

### Build Errors

**Frontend build fails:**
```bash
cd client
rm -rf node_modules package-lock.json
npm install
npm run build
```

**Backend issues:**
```bash
cd server
rm -rf node_modules package-lock.json
npm install
npm start
```

## 🎯 Best Practices

1. **User Authentication** - Add JWT or session-based auth
2. **Rate Limiting** - Limit Excel generation requests per user
3. **File Cleanup** - Delete old Excel files periodically:
   ```javascript
   // Add cron job to delete files older than 24 hours
   ```
4. **Error Handling** - Add comprehensive error handling and logging
5. **Database Integration** - Replace mock data with real database queries
6. **Email Notifications** - Send email when large files are ready
7. **File Size Limits** - Limit maximum Excel file size
8. **Queue Monitoring** - Use Bull Board for queue visualization

## 📊 Monitoring with Bull Board

Install Bull Board for visual queue monitoring:

```bash
cd server
npm install @bull-board/express @bull-board/api @bull-board/ui
```

**Add to `server/server.js`:**
```javascript
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ExpressAdapter } from '@bull-board/express';

const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath('/admin/queues');

createBullBoard({
  queues: [new BullMQAdapter(excelQueue)],
  serverAdapter,
});

app.use('/admin/queues', serverAdapter.getRouter());
```

Visit: **http://localhost:3000/admin/queues**

## 📝 Package.json Files

### Server Dependencies

```json
{
  "name": "excel-server",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  },
  "dependencies": {
    "bullmq": "^5.13.2",
    "cors": "^2.8.5",
    "express": "^4.19.2",
    "ioredis": "^5.4.1",
    "socket.io": "^4.7.5",
    "xlsx": "^0.18.5"
  },
  "devDependencies": {
    "nodemon": "^3.1.4"
  }
}
```

### Client Dependencies

```json
{
  "name": "excel-client",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "lint": "eslint ."
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "socket.io-client": "^4.7.5"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.1",
    "eslint": "^9.9.0",
    "vite": "^5.4.1"
  }
}
```

## 🔒 Security Considerations

1. **Add authentication** - Verify user identity before generating files
2. **Validate input** - Sanitize userId and filters
3. **Rate limiting** - Prevent abuse with express-rate-limit
4. **File access control** - Ensure users can only download their own files
5. **HTTPS** - Use SSL/TLS in production
6. **Environment variables** - Never commit secrets to git

## 📧 Support

For issues and questions:
- Open an issue on GitHub
- Check existing issues for solutions

## 🙏 Acknowledgments

- [BullMQ](https://docs.bullmq.io/) - Queue management
- [Socket.IO](https://socket.io/) - Real-time communication
- [SheetJS](https://sheetjs.com/) - Excel generation
- [Vite](https://vitejs.dev/) - Frontend tooling
- [React](https://react.dev/) - UI library

## 📄 License

MIT License - feel free to use this project for personal or commercial purposes.

---

**Built with ❤️ using Node.js, React, and BullMQ**