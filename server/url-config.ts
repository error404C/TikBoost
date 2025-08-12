export class URLConfig {
  private mainURL: string;
  private adminURL: string;
  
  constructor() {
    this.detectURLs();
  }

  private detectURLs() {
    // Auto-detect URLs based on deployment environment
    if (process.env.RENDER_EXTERNAL_URL) {
      // Running on Render
      this.mainURL = process.env.RENDER_EXTERNAL_URL;
      this.adminURL = `${process.env.RENDER_EXTERNAL_URL}/admin`;
    } else if (process.env.REPLIT_DEV_DOMAIN) {
      // Running on Replit
      this.mainURL = `https://${process.env.REPLIT_DEV_DOMAIN}`;
      this.adminURL = `https://${process.env.REPLIT_DEV_DOMAIN}/admin`;
    } else {
      // Local development or custom
      const port = process.env.PORT || 5000;
      this.mainURL = process.env.WEB_APP_URL || `http://localhost:${port}`;
      this.adminURL = process.env.ADMIN_WEB_URL || `http://localhost:${port}/admin`;
    }

    console.log('🌐 URL Configuration Detected:');
    console.log(`   Main App URL: ${this.mainURL}`);
    console.log(`   Admin Panel URL: ${this.adminURL}`);
  }

  getMainURL(): string {
    return this.mainURL;
  }

  getAdminURL(): string {
    return this.adminURL;
  }

  updateTelegramBotURLs(bot: any) {
    // Update bot URLs
    if (bot && typeof bot.setWebAppURL === 'function') {
      bot.setWebAppURL(this.mainURL);
      bot.setAdminWebURL(this.adminURL);
    }
    
    // Set environment variables for the bot
    process.env.WEB_APP_URL = this.mainURL;
    process.env.ADMIN_WEB_URL = this.adminURL;
    
    console.log('✅ Telegram bot URLs updated automatically');
  }
}