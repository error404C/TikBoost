import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertTaskSchema, insertPurchaseSchema, insertAdminSettingsSchema, insertCoinPackageSchema, insertCoinPurchaseSchema } from "@shared/schema";
import { z } from "zod";
import { authenticateWebApp, requireAdmin, getCurrentUser } from "./auth";
import type { AuthenticatedRequest } from "./auth";

export async function registerRoutes(app: Express): Promise<Server> {
  // Authentication routes
  app.get("/api/auth/user", authenticateWebApp, getCurrentUser);

  // User routes  
  app.post("/api/users", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const telegramId = userData.telegramId?.toString();
      if (!telegramId) {
        return res.status(400).json({ message: "Telegram ID is required" });
      }
      
      const existingUser = await storage.getUserByTelegramId(telegramId);
      if (existingUser) {
        return res.json(existingUser);
      }

      // Generate unique referral code
      const referralCode = `USER${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
      
      const settings = await storage.getAdminSettings();
      
      const user = await storage.createUser({
        ...userData,
        referralCode,
        coinBalance: settings.signupBonus,
      });

      // Create signup activity
      await storage.createActivity(
        user.id,
        "signup",
        "Welcome bonus received",
        settings.signupBonus
      );

      // Handle referral if referred by someone
      if (userData.referredBy) {
        const referrer = await storage.getUserByReferralCode(userData.referredBy);
        if (referrer) {
          await storage.updateUser(referrer.id, {
            coinBalance: referrer.coinBalance + settings.referralBonus
          });
          
          await storage.createReferral(referrer.id, user.id, settings.referralBonus);
          await storage.createActivity(
            referrer.id,
            "referral",
            `Referral bonus from @${user.username}`,
            settings.referralBonus
          );
        }
      }

      res.json(user);
    } catch (error) {
      res.status(400).json({ message: "Invalid user data" });
    }
  });

  app.get("/api/users/:telegramId", async (req, res) => {
    try {
      const user = await storage.getUserByTelegramId(req.params.telegramId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.get("/api/users/:userId/stats", async (req, res) => {
    try {
      const stats = await storage.getUserStats(req.params.userId);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.get("/api/users/:userId/activities", async (req, res) => {
    try {
      const activities = await storage.getActivities(req.params.userId);
      res.json(activities);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Task routes
  app.get("/api/tasks", async (req, res) => {
    try {
      const tasks = await storage.getTasks(true);
      res.json(tasks);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.post("/api/tasks", async (req, res) => {
    try {
      const taskData = insertTaskSchema.parse(req.body);
      const task = await storage.createTask(taskData);
      res.json(task);
    } catch (error) {
      res.status(400).json({ message: "Invalid task data" });
    }
  });

  app.post("/api/tasks/:taskId/complete", async (req, res) => {
    try {
      const { taskId } = req.params;
      const { userId } = req.body;

      if (!userId) {
        return res.status(400).json({ message: "User ID is required" });
      }

      // Check if user already completed this task
      const hasCompleted = await storage.hasUserCompletedTask(taskId, userId);
      if (hasCompleted) {
        return res.status(400).json({ message: "Task already completed by user" });
      }

      const task = await storage.getTask(taskId);
      if (!task || !task.isActive) {
        return res.status(404).json({ message: "Task not found or inactive" });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Create task completion
      await storage.createTaskCompletion(taskId, userId);

      // Update user's coin balance
      await storage.updateUser(userId, {
        coinBalance: user.coinBalance + task.reward
      });

      // Create activity
      await storage.createActivity(
        userId,
        "earn",
        `Earned ${task.reward} coins for ${task.type === "follow" ? "following" : "liking"} ${task.target}`,
        task.reward
      );

      // Update task completion count
      const newCompletions = task.currentCompletions + 1;
      const updatedTask = await storage.updateTask(taskId, {
        currentCompletions: newCompletions,
        isActive: newCompletions < task.completionsRequired
      });

      res.json({ message: "Task completed successfully", task: updatedTask });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.delete("/api/tasks/:taskId", async (req, res) => {
    try {
      const deleted = await storage.deleteTask(req.params.taskId);
      if (!deleted) {
        return res.status(404).json({ message: "Task not found" });
      }
      res.json({ message: "Task deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Purchase routes
  app.post("/api/purchases", async (req, res) => {
    try {
      const purchaseData = insertPurchaseSchema.parse(req.body);
      
      const user = await storage.getUser(purchaseData.userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      if (user.coinBalance < purchaseData.cost) {
        return res.status(400).json({ message: "Insufficient coins" });
      }

      // Deduct coins from user
      await storage.updateUser(purchaseData.userId, {
        coinBalance: user.coinBalance - purchaseData.cost,
        hasCompletedFirstPurchase: true
      });

      // Create purchase
      const purchase = await storage.createPurchase(purchaseData);

      // Create activity
      await storage.createActivity(
        purchaseData.userId,
        "spend",
        `Purchased ${purchaseData.quantity} ${purchaseData.type} for ${purchaseData.target}`,
        -purchaseData.cost
      );

      // Create tasks for users to complete the purchase
      const settings = await storage.getAdminSettings();
      const reward = purchaseData.type === "followers" ? settings.followReward : settings.likeReward;
      
      await storage.createTask({
        type: purchaseData.type === "followers" ? "follow" : "like",
        target: purchaseData.target,
        reward,
        completionsRequired: purchaseData.quantity,
        createdBy: "system"
      });

      res.json(purchase);
    } catch (error) {
      res.status(400).json({ message: "Invalid purchase data" });
    }
  });

  app.get("/api/purchases/:userId", async (req, res) => {
    try {
      const purchases = await storage.getPurchases(req.params.userId);
      res.json(purchases);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Referral routes
  app.get("/api/referrals/:userId", async (req, res) => {
    try {
      const referrals = await storage.getReferrals(req.params.userId);
      
      // Get referred user details
      const referralDetails = await Promise.all(
        referrals.map(async (referral) => {
          const referredUser = await storage.getUser(referral.referredId);
          return {
            ...referral,
            referredUser: referredUser ? {
              username: referredUser.username,
              joinedAt: referredUser.joinedAt,
              hasCompletedFirstPurchase: referredUser.hasCompletedFirstPurchase
            } : null
          };
        })
      );

      res.json(referralDetails);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Admin routes
  app.get("/api/admin/settings", async (req, res) => {
    try {
      const settings = await storage.getAdminSettings();
      res.json(settings);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.put("/api/admin/settings", async (req, res) => {
    try {
      const settingsData = insertAdminSettingsSchema.parse(req.body);
      const settings = await storage.updateAdminSettings(settingsData);
      res.json(settings);
    } catch (error) {
      res.status(400).json({ message: "Invalid settings data" });
    }
  });

  app.get("/api/admin/stats", async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const tasks = await storage.getTasks(false);
      const allPurchases = await storage.getCoinPurchases();

      const totalUsers = users.length;
      const activeTasks = tasks.filter(task => task.isActive).length;
      const coinsDistributed = users.reduce((sum, user) => sum + user.coinBalance, 0);
      const revenue = allPurchases.reduce((sum, purchase) => sum + purchase.cost * 0.001, 0); // Assuming 1000 coins = $1

      res.json({
        totalUsers,
        activeTasks,
        coinsDistributed,
        revenue: Math.round(revenue)
      });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.get("/api/admin/tasks", async (req, res) => {
    try {
      const tasks = await storage.getTasks(false);
      res.json(tasks);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.get("/api/admin/users", async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.post("/api/admin/gift-coins", async (req, res) => {
    try {
      const { userId, amount } = req.body;
      
      // Find user by ID or username
      let user = await storage.getUser(userId);
      if (!user) {
        const allUsers = await storage.getAllUsers();
        user = allUsers.find(u => u.username === userId || u.telegramId === userId);
      }
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Update user's coin balance
      const updatedUser = await storage.updateUser(user.id, {
        coinBalance: user.coinBalance + amount
      });

      res.json({ message: "Coins gifted successfully", user: updatedUser });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Get payment notifications for admin panel
  app.get("/api/admin/payments", async (req, res) => {
    try {
      const purchases = await storage.getCoinPurchases();
      res.json(purchases);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Update payment status (approve/reject)
  app.put("/api/admin/payments/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { status, coins } = req.body;
      
      const updatedPurchase = await storage.updateCoinPurchase(id, { 
        status, 
        confirmedAt: status === 'confirmed' ? new Date() : null,
        confirmedBy: status === 'confirmed' ? 'admin' : null 
      });
      
      if (!updatedPurchase) {
        return res.status(404).json({ message: "Purchase not found" });
      }
      
      // If approved, add coins to user's balance
      if (status === 'confirmed' && coins) {
        const user = await storage.getUser(updatedPurchase.userId);
        if (user) {
          await storage.updateUser(user.id, {
            coinBalance: user.coinBalance + coins
          });
          
          // Create activity record
          await storage.createActivity(
            user.id,
            'purchase_confirmed',
            `Coin purchase confirmed: ${coins} coins`,
            coins
          );
        }
      }
      
      res.json({ message: "Payment status updated", purchase: updatedPurchase });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Coin package routes
  app.get("/api/coin-packages", async (req, res) => {
    try {
      const packages = await storage.getCoinPackages(true); // Only active packages
      res.json(packages);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.post("/api/coin-packages", authenticateWebApp, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const packageData = insertCoinPackageSchema.parse(req.body);
      const coinPackage = await storage.createCoinPackage({
        ...packageData,
        createdBy: req.user.id,
      });
      res.json(coinPackage);
    } catch (error) {
      res.status(400).json({ message: "Invalid package data" });
    }
  });

  app.put("/api/coin-packages/:id", authenticateWebApp, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const updates = req.body;
      const coinPackage = await storage.updateCoinPackage(req.params.id, updates);
      if (!coinPackage) {
        return res.status(404).json({ message: "Package not found" });
      }
      res.json(coinPackage);
    } catch (error) {
      res.status(400).json({ message: "Invalid package data" });
    }
  });

  app.delete("/api/coin-packages/:id", authenticateWebApp, requireAdmin, async (req, res) => {
    try {
      const deleted = await storage.deleteCoinPackage(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Package not found" });
      }
      res.json({ message: "Package deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  // Coin purchase routes
  app.get("/api/coin-purchases", authenticateWebApp, async (req: AuthenticatedRequest, res) => {
    try {
      const purchases = await storage.getCoinPurchases(req.user.id);
      res.json(purchases);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.post("/api/coin-purchases", authenticateWebApp, async (req: AuthenticatedRequest, res) => {
    try {
      const purchaseData = insertCoinPurchaseSchema.parse(req.body);
      
      // Get package details to set coins and price
      const coinPackage = await storage.getCoinPackage(purchaseData.packageId);
      if (!coinPackage || !coinPackage.isActive) {
        return res.status(400).json({ message: "Invalid or inactive package" });
      }
      
      const purchase = await storage.createCoinPurchase({
        ...purchaseData,
        userId: req.user.id,
        coins: coinPackage.coins,
        price: coinPackage.price,
      });
      
      res.json(purchase);
    } catch (error) {
      res.status(400).json({ message: "Invalid purchase data" });
    }
  });

  // Admin routes for managing coin purchases
  app.get("/api/admin/coin-purchases", authenticateWebApp, requireAdmin, async (req, res) => {
    try {
      const status = req.query.status as string | undefined;
      const purchases = await storage.getCoinPurchases(undefined, status);
      res.json(purchases);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.put("/api/admin/coin-purchases/:id/confirm", authenticateWebApp, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const purchase = await storage.getCoinPurchase(req.params.id);
      if (!purchase) {
        return res.status(404).json({ message: "Purchase not found" });
      }

      if (purchase.status !== "pending") {
        return res.status(400).json({ message: "Purchase is not pending" });
      }

      // Update purchase status
      const updatedPurchase = await storage.updateCoinPurchase(req.params.id, {
        status: "confirmed",
        confirmedAt: new Date(),
        confirmedBy: req.user.id,
      });

      // Add coins to user balance
      const user = await storage.getUser(purchase.userId);
      if (user) {
        await storage.updateUser(user.id, {
          coinBalance: user.coinBalance + purchase.coins,
        });

        // Create activity record
        await storage.createActivity(
          user.id,
          "purchase",
          `Coin purchase confirmed - ${purchase.coins} coins`,
          purchase.coins
        );
      }

      res.json(updatedPurchase);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.put("/api/admin/coin-purchases/:id/reject", authenticateWebApp, requireAdmin, async (req: AuthenticatedRequest, res) => {
    try {
      const purchase = await storage.getCoinPurchase(req.params.id);
      if (!purchase) {
        return res.status(404).json({ message: "Purchase not found" });
      }

      if (purchase.status !== "pending") {
        return res.status(400).json({ message: "Purchase is not pending" });
      }

      const updatedPurchase = await storage.updateCoinPurchase(req.params.id, {
        status: "rejected",
        confirmedAt: new Date(),
        confirmedBy: req.user.id,
      });

      res.json(updatedPurchase);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  app.get("/api/admin/coin-packages", authenticateWebApp, requireAdmin, async (req, res) => {
    try {
      const packages = await storage.getCoinPackages(false); // All packages including inactive
      res.json(packages);
    } catch (error) {
      res.status(500).json({ message: "Server error" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
