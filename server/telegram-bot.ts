import { Telegraf, Context, Markup } from 'telegraf';
import { storage } from './storage';
import { randomUUID } from 'crypto';

interface BotContext extends Context {
  session?: {
    userId?: string;
    waitingForChannel?: boolean;
  };
}

export class TelegramBot {
  private bot: Telegraf<BotContext>;
  private channelId: string = process.env.TELEGRAM_CHANNEL_ID || '';
  private webAppUrl: string;
  private adminWebUrl: string;
  private globalAdminId: string = "7578254597";
  private botUsername: string = "ProBoosTerX_bot";

  constructor(token: string) {
    this.bot = new Telegraf<BotContext>(token);
    this.webAppUrl = process.env.WEB_APP_URL || 'https://your-app.replit.app';
    this.adminWebUrl = process.env.ADMIN_WEB_URL || 'https://your-app.replit.app/admin';
    this.setupMiddleware();
    this.setupCommands();
    this.setupCallbacks();
  }

  setWebAppURL(url: string) {
    this.webAppUrl = url;
    console.log(`📱 Main Web App URL set to: ${url}`);
  }

  setAdminWebURL(url: string) {
    this.adminWebUrl = url;
    console.log(`🔧 Admin Web URL set to: ${url}`);
  }

  private setupMiddleware() {
    // Simple session middleware
    this.bot.use((ctx, next) => {
      if (!ctx.session) {
        ctx.session = {};
      }
      return next();
    });
  }

  private setupCommands() {
    // Start command
    this.bot.start(async (ctx) => {
      const telegramId = ctx.from?.id.toString();
      const username = ctx.from?.username || ctx.from?.first_name || 'Unknown';
      const referralCode = ctx.message?.text.split(' ')[1]; // Get referral code from /start ref_code

      if (!telegramId) return;

      // Check if user already exists
      const existingUser = await storage.getUserByTelegramId(telegramId);
      if (existingUser) {
        return this.showMainMenu(ctx, existingUser);
      }

      // Welcome message
      await ctx.reply(
        `🚀 Welcome to TikTok Booster Bot! 

I'll help you grow your TikTok presence by earning coins and boosting your profile.

To get started, you need to join our official channel first.`,
        Markup.inlineKeyboard([
          [Markup.button.url('📢 Join Channel', `https://t.me/${process.env.TELEGRAM_CHANNEL_USERNAME || 'your_channel'}`)],
          [Markup.button.callback('✅ I Joined', `join_channel:${telegramId}:${username}:${referralCode || ''}`)]
        ])
      );
    });

    // Help command
    this.bot.help((ctx) => {
      ctx.reply(`
🤖 TikTok Booster Bot Help

Commands:
/start - Start the bot
/balance - Check your coin balance  
/tasks - View available tasks
/boost - Open boost menu
/referral - Get your referral link
/admin - Admin panel (admins only)

How it works:
1️⃣ Complete tasks to earn coins
2️⃣ Use coins to buy followers/likes
3️⃣ Refer friends to earn bonus coins

Need help? Contact support: @support
      `);
    });

    // Balance command
    this.bot.command('balance', async (ctx) => {
      const telegramId = ctx.from?.id.toString();
      if (!telegramId) return;

      const user = await storage.getUserByTelegramId(telegramId);
      if (!user) {
        return ctx.reply('❌ You need to start the bot first. Use /start');
      }

      const stats = await storage.getUserStats(user.id);
      
      await ctx.reply(
        `💰 Your Balance

🪙 Coins: ${user.coinBalance.toLocaleString()}
📊 Total Earned: ${stats.totalEarned.toLocaleString()}
👥 Followers Gained: ${stats.followersGained.toLocaleString()}
❤️ Likes Received: ${stats.likesReceived.toLocaleString()}
🔗 Referrals: ${stats.referralsCount}`,
        Markup.inlineKeyboard([
          [Markup.button.webApp('🌐 Open Web App', this.webAppUrl)]
        ])
      );
    });

    // Tasks command
    this.bot.command('tasks', async (ctx) => {
      const telegramId = ctx.from?.id.toString();
      if (!telegramId) return;

      const user = await storage.getUserByTelegramId(telegramId);
      if (!user) {
        return ctx.reply('❌ You need to start the bot first. Use /start');
      }

      const tasks = await storage.getTasks(true);
      
      if (tasks.length === 0) {
        return ctx.reply(
          '📝 No tasks available right now. Check back later!',
          Markup.inlineKeyboard([
            [Markup.button.webApp('🌐 Open Web App', this.webAppUrl)]
          ])
        );
      }

      let message = '📝 Available Tasks:\n\n';
      tasks.slice(0, 5).forEach((task, index) => {
        const progress = `${task.currentCompletions}/${task.completionsRequired}`;
        message += `${index + 1}. ${task.type === 'follow' ? '👥' : '❤️'} ${task.target}\n`;
        message += `   🪙 Reward: ${task.reward} coins | Progress: ${progress}\n\n`;
      });

      await ctx.reply(
        message,
        Markup.inlineKeyboard([
          [Markup.button.webApp('🌐 Complete Tasks', this.webAppUrl)]
        ])
      );
    });

    // Admin command
    this.bot.command('admin', async (ctx) => {
      const telegramId = ctx.from?.id.toString();
      if (!telegramId) return;

      // Check if user is global admin or has admin privileges
      const isGlobalAdmin = telegramId === this.globalAdminId;
      const user = await storage.getUserByTelegramId(telegramId);
      
      if (!isGlobalAdmin && (!user || !user.isAdmin)) {
        return ctx.reply('❌ Access denied. Admin privileges required.');
      }

      const adminStats = {
        totalUsers: (await storage.getAllUsers()).length,
        activeTasks: (await storage.getTasks(true)).length,
        coinsDistributed: (await storage.getAllUsers()).reduce((sum, u) => sum + u.coinBalance, 0)
      };

      await ctx.reply(
        `⚙️ Admin Panel

👥 Total Users: ${adminStats.totalUsers}
📝 Active Tasks: ${adminStats.activeTasks}  
🪙 Coins Distributed: ${adminStats.coinsDistributed.toLocaleString()}

Use the admin web interface for full controls:
- Add/Remove Must Follow Channels
- Change Signup Bonus
- Add Tasks Manually
- View All Users Dashboard
- Gift Coins to Users`,
        Markup.inlineKeyboard([
          [Markup.button.webApp('🔧 Admin Panel', this.adminWebUrl)]
        ])
      );
    });

    // Referral command
    this.bot.command('refer', async (ctx) => {
      const telegramId = ctx.from?.id.toString();
      if (!telegramId) return;

      const user = await storage.getUserByTelegramId(telegramId);
      if (!user) {
        return ctx.reply('❌ You need to start the bot first. Use /start');
      }

      const referralLink = `https://t.me/${this.botUsername}?start=${user.referralCode}`;
      const stats = await storage.getUserStats(user.id);
      
      await ctx.reply(
        `🔗 Your Referral Link

Share this link with friends to earn bonus coins!

${referralLink}

📊 Referral Stats:
👥 Total Referrals: ${stats.referralsCount}
🪙 Bonus Earned: ${stats.referralsCount * 100} coins

💰 You earn 100 coins for each friend who joins!`,
        Markup.inlineKeyboard([
          [Markup.button.url('📤 Share Link', `https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent('🚀 Join TikTok Booster and grow your profile!')}`)]
        ])
      );
    });
  }

  private setupCallbacks() {
    // Handle channel join verification
    this.bot.action(/join_channel:(.+):(.+):(.*)/, async (ctx) => {
      const match = ctx.match;
      if (!match) return;
      const [, telegramId, username, referralCode] = match;
      
      try {
        // Check if user joined the channel
        if (this.channelId) {
          const member = await ctx.telegram.getChatMember(this.channelId, parseInt(telegramId));
          if (!member || ['left', 'kicked'].includes(member.status)) {
            return ctx.answerCbQuery('❌ Please join our channel first!', { show_alert: true });
          }
        }

        // Create user account
        const referralCodeForUser = referralCode || undefined;
        const user = await storage.createUser({
          telegramId,
          username: username.startsWith('@') ? username : `@${username}`,
          referredBy: referralCodeForUser
        });

        ctx.answerCbQuery('✅ Welcome! Account created successfully!');
        
        await ctx.editMessageText(
          `🎉 Welcome to TikTok Booster, ${username}!

Your account has been created successfully!
🪙 Welcome Bonus: 500 coins added to your account!

You can now:
• Complete tasks to earn more coins
• Buy followers and likes for your TikTok
• Refer friends to earn bonus coins`,
          Markup.inlineKeyboard([
            [Markup.button.webApp('🌐 Open Web App', this.webAppUrl)]
          ])
        );

        // Send referral link if first purchase completed
        if (user.hasCompletedFirstPurchase) {
          await ctx.reply(
            `🔗 Your Referral Link:
${this.webAppUrl}?ref=${user.referralCode}

Share this link with friends to earn bonus coins!`
          );
        }

      } catch (error) {
        console.error('Error verifying channel membership:', error);
        ctx.answerCbQuery('❌ Error verifying membership. Please try again.');
      }
    });

    // Handle web app data
    this.bot.on('web_app_data', async (ctx) => {
      if (!ctx.webAppData?.data) return;
      const data = JSON.parse(ctx.webAppData.data);
      
      if (data.type === 'purchase_completed' && data.isFirstPurchase) {
        const telegramId = ctx.from?.id.toString();
        if (!telegramId) return;

        const user = await storage.getUserByTelegramId(telegramId);
        if (user) {
          await ctx.reply(
            `🎉 First purchase completed!

🔗 Your Referral Link:
${this.webAppUrl}?ref=${user.referralCode}

Share this with friends to earn bonus coins!

You need to refer 5 people to continue using advanced features.`
          );
        }
      }
    });
  }

  private async showMainMenu(ctx: BotContext, user: any) {
    const stats = await storage.getUserStats(user.id);
    
    await ctx.reply(
      `👋 Welcome back, ${user.username}!

💰 Balance: ${user.coinBalance.toLocaleString()} coins
📊 Total Earned: ${stats.totalEarned.toLocaleString()} coins
🔗 Referrals: ${stats.referralsCount}`,
      Markup.inlineKeyboard([
        [Markup.button.webApp('🌐 Open TikTok Booster', this.webAppUrl)],
        [
          Markup.button.callback('💰 Balance', 'balance'),
          Markup.button.callback('📝 Tasks', 'tasks')
        ],
        [
          Markup.button.callback('🚀 Boost Profile', 'boost'),
          Markup.button.callback('🔗 Referral', 'referral')
        ]
      ])
    );
  }

  public async start() {
    if (!process.env.TELEGRAM_BOT_TOKEN) {
      throw new Error('TELEGRAM_BOT_TOKEN environment variable is required');
    }

    console.log('Starting Telegram bot...');
    await this.bot.launch();
    
    // Enable graceful stop
    process.once('SIGINT', () => this.bot.stop('SIGINT'));
    process.once('SIGTERM', () => this.bot.stop('SIGTERM'));
    
    console.log('✅ Telegram bot started successfully!');
  }

  public getBot() {
    return this.bot;
  }

  // Notification methods for coin purchases
  public async notifyAdminNewPurchase(purchaseData: any) {
    const adminUsers = await storage.getAllUsers();
    const admins = adminUsers.filter(user => user.isAdmin);
    
    const message = `🛒 NEW COIN PURCHASE ALERT!

👤 User: ${purchaseData.username}
💰 Amount: ${purchaseData.coins.toLocaleString()} coins
💵 Price: ₦${purchaseData.price.toLocaleString()}
👨‍💼 Sender: ${purchaseData.senderName}
📅 Date: ${new Date().toLocaleString()}

Please verify the payment and confirm the purchase.`;

    for (const admin of admins) {
      try {
        await this.bot.telegram.sendMessage(admin.telegramId, message);
      } catch (error) {
        console.error(`Failed to notify admin ${admin.telegramId}:`, error);
      }
    }
  }

  public async notifyUserPurchaseConfirmed(telegramId: string, coins: number) {
    try {
      await this.bot.telegram.sendMessage(
        telegramId,
        `✅ PAYMENT CONFIRMED!

Your coin purchase has been confirmed!
💰 ${coins.toLocaleString()} coins have been added to your account.

Thank you for your purchase! 🎉`
      );
    } catch (error) {
      console.error(`Failed to notify user ${telegramId}:`, error);
    }
  }

  public async notifyUserPurchaseRejected(telegramId: string, reason?: string) {
    try {
      await this.bot.telegram.sendMessage(
        telegramId,
        `❌ PAYMENT REJECTED

Unfortunately, your coin purchase could not be confirmed.
${reason ? `Reason: ${reason}` : ''}

Please contact support if you believe this is an error.`
      );
    } catch (error) {
      console.error(`Failed to notify user ${telegramId}:`, error);
    }
  }
}