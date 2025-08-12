import { Home, ListTodo, Rocket, Share, CreditCard } from "lucide-react";

interface MainNavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export function MainNavigation({ activeTab, onTabChange }: MainNavigationProps) {
  const tabs = [
    { id: "dashboard", label: "Dashboard", icon: Home },
    { id: "earn", label: "Earn Coins", icon: ListTodo },
    { id: "buy", label: "Buy Coins", icon: CreditCard },
    { id: "boost", label: "Boost Profile", icon: Rocket },
    { id: "referrals", label: "Referrals", icon: Share },
  ];

  return (
    <nav className="bg-surface border-b border-surface-light">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex space-x-8 overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? "border-primary text-primary"
                    : "border-transparent text-gray-400 hover:text-white"
                }`}
                data-testid={`tab-${tab.id}`}
              >
                <Icon className="inline mr-2 w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
