# TikTok Booster - Telegram Bot & Web App

A comprehensive Telegram bot system with web interface for TikTok engagement services, featuring coin-based purchases, referral programs, and admin controls.

## Features

- 🤖 **Telegram Bot Integration** - Complete bot with user onboarding and notifications
- 💰 **Coin Economy** - Earn coins through tasks, buy with real money
- 💳 **Opay Payment Integration** - Real money coin purchases with admin approval
- 👥 **Referral System** - Earn coins by referring friends
- 📊 **Admin Dashboard** - Manage tasks, users, and coin packages
- 📱 **Responsive Web App** - Mobile-first React interface

## Deployment on Render

### Prerequisites

1. **GitHub Repository** - Push this code to your GitHub repo
2. **Telegram Bot Token** - Get from [@BotFather](https://t.me/botfather)
3. **Database** - Neon PostgreSQL database (or any PostgreSQL provider)

### Environment Variables

Set these in your Render dashboard:

```
TELEGRAM_BOT_TOKEN=your_bot_token_here
TURSO_DATABASE_URL=libsql://your-database.turso.io
TURSO_AUTH_TOKEN=your_turso_token_here
NODE_ENV=production
```

### Deploy Steps

1. **Push to GitHub:**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin YOUR_GITHUB_REPO_URL
   git push -u origin main
   ```

2. **Create Render Service:**
   - Go to [Render Dashboard](https://render.com)
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - Use these settings:
     - **Build Command:** `npm install && npm run build`
     - **Start Command:** `npm start`
     - **Environment:** Node
     - **Plan:** Free

3. **Set Environment Variables** in Render dashboard

4. **Deploy** - Render will automatically build and deploy

### After Deployment

The console will show:
```
🎉 TIKTOK BOOSTER LIVE!
📱 Web App URL: https://your-app.onrender.com
🤖 Telegram Bot: ACTIVE
💾 Database: CONNECTED
```

## Local Development

```bash
npm install
npm run dev
```

## Project Structure

- `/client` - React web application
- `/server` - Express.js API server
- `/shared` - Shared TypeScript schemas
- `render.yaml` - Render deployment configuration

## Payment Integration

- **Payment Provider:** Opay
- **Account:** 7025991844 (Destiny scoot eghaghe)
- **Workflow:** User pays → Admin confirms → Coins added

## Tech Stack

- **Frontend:** React, TypeScript, Tailwind CSS, Radix UI
- **Backend:** Express.js, Node.js, TypeScript
- **Database:** PostgreSQL with Drizzle ORM
- **Bot:** Telegraf (Telegram Bot Framework)
- **Deployment:** Render