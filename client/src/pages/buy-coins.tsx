import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Coins, CreditCard, Clock, CheckCircle, XCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { apiRequest } from "@/lib/queryClient";

interface CoinPackage {
  id: string;
  name: string;
  coins: number;
  price: number;
  isActive: boolean;
  createdAt: string;
}

interface CoinPurchase {
  id: string;
  packageId: string;
  coins: number;
  price: number;
  senderName: string;
  status: "pending" | "confirmed" | "rejected";
  createdAt: string;
}

interface PaymentDialogProps {
  package: CoinPackage | null;
  isOpen: boolean;
  onClose: () => void;
  onPurchase: (senderName: string) => void;
}

function PaymentDialog({ package: coinPackage, isOpen, onClose, onPurchase }: PaymentDialogProps) {
  const [senderName, setSenderName] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (senderName.trim()) {
      onPurchase(senderName.trim());
      setSenderName("");
      onClose();
    }
  };

  if (!coinPackage) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Complete Your Purchase</DialogTitle>
          <DialogDescription>
            You're buying {coinPackage.coins} coins for ₦{coinPackage.price.toLocaleString()}
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
            <h3 className="font-semibold text-yellow-800 dark:text-yellow-200 mb-2">
              Payment Details
            </h3>
            <div className="space-y-1 text-sm text-yellow-700 dark:text-yellow-300">
              <p><strong>Account Number:</strong> 7025991844</p>
              <p><strong>Account Name:</strong> Destiny Scoot Eghaghe</p>
              <p><strong>Bank:</strong> Opay</p>
              <p><strong>Amount:</strong> ₦{coinPackage.price.toLocaleString()}</p>
            </div>
          </div>

          <div className="text-sm text-gray-600 dark:text-gray-400">
            Please send the exact amount to the account details above, then enter your name below and click "I've Made the Payment".
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="senderName">Your Full Name (as it appears on your account)</Label>
              <Input
                id="senderName"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Enter your full name"
                required
              />
            </div>
            
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={onClose} className="flex-1">
                Cancel
              </Button>
              <Button type="submit" className="flex-1">
                I've Made the Payment
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface BuyCoinsProps {
  user: any;
}

export function BuyCoins({ user }: BuyCoinsProps) {
  const [selectedPackage, setSelectedPackage] = useState<CoinPackage | null>(null);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch coin packages
  const { data: packages = [], isLoading: packagesLoading } = useQuery<CoinPackage[]>({
    queryKey: ["/api/coin-packages"],
  });

  // Fetch user's purchase history
  const { data: purchases = [], isLoading: purchasesLoading } = useQuery<CoinPurchase[]>({
    queryKey: ["/api/coin-purchases"],
  });

  // Create purchase mutation
  const createPurchase = useMutation({
    mutationFn: async (data: { packageId: string; senderName: string }) => {
      return apiRequest('/api/coin-purchases', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/coin-purchases"] });
      toast({
        title: "Purchase Submitted!",
        description: "Your payment is being reviewed. You'll be notified once confirmed.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to submit purchase. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handlePurchase = (packageId: string) => {
    const coinPackage = packages.find(p => p.id === packageId);
    if (coinPackage) {
      setSelectedPackage(coinPackage);
      setShowPaymentDialog(true);
    }
  };

  const handlePaymentSubmit = (senderName: string) => {
    if (selectedPackage) {
      createPurchase.mutate({
        packageId: selectedPackage.id,
        senderName,
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge variant="secondary" className="flex items-center gap-1">
          <Clock className="w-3 h-3" />
          Pending
        </Badge>;
      case "confirmed":
        return <Badge variant="default" className="flex items-center gap-1 bg-green-600">
          <CheckCircle className="w-3 h-3" />
          Confirmed
        </Badge>;
      case "rejected":
        return <Badge variant="destructive" className="flex items-center gap-1">
          <XCircle className="w-3 h-3" />
          Rejected
        </Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  if (packagesLoading || purchasesLoading) {
    return (
      <div className="p-4 space-y-4">
        <div className="animate-pulse space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-bold text-white">Buy Coins</h1>
        <p className="text-gray-400">Purchase coins to boost your TikTok profile</p>
        <div className="bg-primary/10 border border-primary/20 rounded-lg p-3 mt-4">
          <p className="text-sm text-primary font-medium">💳 Payment via Opay</p>
          <p className="text-xs text-gray-400">Account: 7025991844 - Destiny scoot eghaghe</p>
        </div>
      </div>

      {/* Available Packages */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-white">Available Packages</h2>
        {packages.length === 0 ? (
          <Card className="bg-surface border-surface-light">
            <CardContent className="p-6 text-center">
              <Coins className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-400">No coin packages available at the moment.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {packages.map((pkg) => (
              <Card key={pkg.id} className="bg-surface border-surface-light hover:border-primary/50 transition-colors">
                <CardHeader className="pb-3">
                  <CardTitle className="text-white flex items-center gap-2">
                    <Coins className="w-5 h-5 text-yellow-500" />
                    {pkg.name}
                  </CardTitle>
                  <CardDescription>
                    Get {pkg.coins.toLocaleString()} coins
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-white">
                      ₦{pkg.price.toLocaleString()}
                    </div>
                    <div className="text-sm text-gray-400">
                      {(pkg.price / pkg.coins).toFixed(2)} per coin
                    </div>
                  </div>
                  <Button
                    onClick={() => handlePurchase(pkg.id)}
                    className="w-full"
                    disabled={createPurchase.isPending}
                  >
                    <CreditCard className="w-4 h-4 mr-2" />
                    Buy Now
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Purchase History */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-white">Purchase History</h2>
        {purchases.length === 0 ? (
          <Card className="bg-surface border-surface-light">
            <CardContent className="p-6 text-center">
              <CreditCard className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-400">No purchases yet.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {purchases.map((purchase) => {
              const pkg = packages.find(p => p.id === purchase.packageId);
              return (
                <Card key={purchase.id} className="bg-surface border-surface-light">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-white">
                          {purchase.coins.toLocaleString()} coins
                        </div>
                        <div className="text-sm text-gray-400">
                          ₦{purchase.price.toLocaleString()} • {new Date(purchase.createdAt).toLocaleDateString()}
                        </div>
                        <div className="text-xs text-gray-500">
                          Sender: {purchase.senderName}
                        </div>
                      </div>
                      <div>
                        {getStatusBadge(purchase.status)}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <PaymentDialog
        package={selectedPackage}
        isOpen={showPaymentDialog}
        onClose={() => setShowPaymentDialog(false)}
        onPurchase={handlePaymentSubmit}
      />
    </div>
  );
}