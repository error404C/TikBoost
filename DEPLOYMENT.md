# Deployment Guide for Render

## Step 1: Push to GitHub

```bash
# Initialize git repository (if not already done)
git init

# Add all files
git add .

# Commit changes
git commit -m "Ready for deployment"

# Add your GitHub repository as remote
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git

# Push to GitHub
git push -u origin main
```

## Step 2: Create Render Account and Service

1. Go to [render.com](https://render.com) and sign up
2. Click "New +" → "Web Service"
3. Connect your GitHub account
4. Select your repository
5. Configure the service:

### Service Configuration:
- **Name:** `tiktok-booster` (or any name you prefer)
- **Environment:** `Node`
- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm start`
- **Plan:** `Free`

## Step 3: Set Environment Variables

In your Render dashboard, add these environment variables:

### Required Variables:
```
TELEGRAM_BOT_TOKEN=your_bot_token_from_botfather
DATABASE_URL=your_postgresql_connection_string
NODE_ENV=production
```

### Get Telegram Bot Token:
1. Message [@BotFather](https://t.me/botfather) on Telegram
2. Use `/newbot` command
3. Follow instructions to get your token

### Get Database URL:
1. Sign up for [Neon](https://neon.tech) (free PostgreSQL)
2. Create a new project
3. Copy the connection string
4. Format: `postgresql://username:password@hostname:port/database?sslmode=require`

## Step 4: Deploy

1. Click "Deploy Latest Commit" in Render dashboard
2. Wait for build to complete (usually 2-3 minutes)
3. Your app will be live at: `https://YOUR_APP_NAME.onrender.com`

## Step 5: Verify Deployment

Once deployed, check the logs in Render dashboard. You should see:

```
🎉 TIKTOK BOOSTER LIVE!
📱 Web App URL: https://your-app.onrender.com
🤖 Telegram Bot: ACTIVE
💾 Database: CONNECTED
```

## Step 6: Configure Telegram Bot

1. Set your bot's webhook to your Render URL
2. Add your web app URL to your bot's menu button
3. Test the bot functionality

## Troubleshooting

### Common Issues:
- **Build fails:** Check if all dependencies are in package.json
- **Bot not responding:** Verify TELEGRAM_BOT_TOKEN is correct
- **Database errors:** Ensure DATABASE_URL is properly formatted
- **App crashes:** Check logs in Render dashboard

### Free Plan Limitations:
- Apps sleep after 15 minutes of inactivity
- 750 hours per month (enough for most projects)
- Apps restart when receiving requests after sleeping

## Getting Your Clone URL

After pushing to GitHub, your clone URL will be:
```
https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
```

Use this URL when setting up the Render service.