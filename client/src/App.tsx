import { useState, useEffect } from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Settings } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { MainNavigation } from "@/components/main-navigation";
import { BottomNavigation } from "@/components/bottom-navigation";
import { Dashboard } from "@/pages/dashboard";
import { EarnCoins } from "@/pages/earn-coins";
import { BuyCoins } from "@/pages/buy-coins";
import { BoostProfile } from "@/pages/boost-profile";
import { Referrals } from "@/pages/referrals";
import { Admin } from "@/pages/admin";
import { AdminPanel } from "@/pages/admin-panel";
import NotFound from "@/pages/not-found";

// Mock user data - In real implementation, this would come from Telegram Bot API
const mockUser = {
  id: "user123",
  telegramId: "7578254597", // Global admin ID
  username: "@admin",
  coinBalance: 1250,
  hasCompletedFirstPurchase: true,
  referralCode: "ADMIN123",
  isAdmin: true, // Set to true to show admin functionality
};

function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [showAdmin, setShowAdmin] = useState(false);

  // Show admin button after 2 seconds for demo purposes
  useEffect(() => {
    if (mockUser.isAdmin) {
      const timer = setTimeout(() => setShowAdmin(true), 2000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
  };

  const handleAdminToggle = () => {
    setActiveTab("admin");
    setShowAdmin(false);
  };

  const renderContent = () => {
    switch (activeTab) {
      case "dashboard":
        return <Dashboard user={mockUser} />;
      case "earn":
        return <EarnCoins user={mockUser} />;
      case "buy":
        return <BuyCoins user={mockUser} />;
      case "boost":
        return <BoostProfile user={mockUser} />;
      case "referrals":
        return <Referrals user={mockUser} />;
      case "admin":
        return <Admin user={mockUser} />;
      default:
        return <Dashboard user={mockUser} />;
    }
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Switch>
          <Route path="/admin">
            <AdminPanel user={mockUser} />
          </Route>
          <Route>
            <div className="min-h-screen bg-dark text-white font-inter overflow-x-hidden">
              <AppHeader coinBalance={mockUser.coinBalance} />
              
              {activeTab !== "admin" && (
                <MainNavigation activeTab={activeTab} onTabChange={handleTabChange} />
              )}

              <main className="min-h-screen pb-20">
                {renderContent()}
              </main>

              <BottomNavigation activeTab={activeTab} onTabChange={handleTabChange} />

              {/* Admin Toggle Button */}
              {showAdmin && mockUser.isAdmin && (
                <Button
                  onClick={handleAdminToggle}
                  className="fixed top-20 right-4 bg-red-600 hover:bg-red-700 text-white p-3 rounded-full shadow-lg transition-colors z-40"
                  data-testid="admin-toggle-button"
                >
                  <Settings className="w-5 h-5" />
                </Button>
              )}

              <Toaster />
            </div>
          </Route>
        </Switch>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
