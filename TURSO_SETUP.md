# Turso Setup Guide (100% Free Database)

## Quick Setup Steps:

### Step 1: Create Turso Account
1. Go to [turso.tech](https://turso.tech)
2. Sign up with GitHub (free, no credit card needed)

### Step 2: Create Database
1. Click "Create Database" 
2. Name it: `tiktok-booster`
3. Choose location closest to your users
4. Click "Create"

### Step 3: Get Your Credentials
After creating the database, you'll see:
1. **Database URL** - Copy this (starts with `libsql://`)
2. **Auth Token** - Click "Generate Token" and copy

### Step 4: Add to Render Environment Variables
In your Render dashboard, add these environment variables:

```
TURSO_DATABASE_URL=libsql://your-database-here.turso.io
TURSO_AUTH_TOKEN=your-token-here
TELEGRAM_BOT_TOKEN=your-bot-token
NODE_ENV=production
```

That's it! Your app will automatically:
- Connect to Turso database
- Create all necessary tables
- Store coin packages, purchases, and user data permanently

## Why Turso is Perfect:
- 100% Free forever (500 databases, 9GB storage)
- SQLite compatible (fast and reliable)  
- Global edge database (fast worldwide)
- No credit card required
- Perfect for your coin purchase system with Opay

Your TikTok Booster will have persistent storage and work perfectly!