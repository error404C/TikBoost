import { Home, ListTodo, Rocket, Share, CreditCard } from "lucide-react";

interface BottomNavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export function BottomNavigation({ activeTab, onTabChange }: BottomNavigationProps) {
  const tabs = [
    { id: "dashboard", label: "Home", icon: Home },
    { id: "earn", label: "Earn", icon: ListTodo },
    { id: "buy", label: "Buy", icon: CreditCard },
    { id: "boost", label: "Boost", icon: Rocket },
    { id: "referrals", label: "Refer", icon: Share },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-surface/95 backdrop-blur-lg border-t border-surface-light md:hidden z-40">
      <div className="grid grid-cols-5 gap-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`flex flex-col items-center py-3 transition-colors ${
                isActive ? "text-primary" : "text-gray-400 hover:text-white"
              }`}
              data-testid={`bottom-tab-${tab.id}`}
            >
              <Icon className="text-lg mb-1 w-5 h-5" />
              <span className="text-xs">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
