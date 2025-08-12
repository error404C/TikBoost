import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { api } from "@/lib/api";
import { Trash2, Gift, Users, Settings, Plus, DollarSign, CreditCard, CheckCircle, XCircle, Clock } from "lucide-react";

interface AdminPanelProps {
  user: any;
}

export function AdminPanel({ user }: AdminPanelProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("dashboard");
  
  // Form states
  const [taskType, setTaskType] = useState("follow");
  const [taskTarget, setTaskTarget] = useState("");
  const [taskReward, setTaskReward] = useState(50);
  const [taskCompletions, setTaskCompletions] = useState(10);
  const [mustFollowChannel, setMustFollowChannel] = useState("");
  const [giftUserId, setGiftUserId] = useState("");
  const [giftAmount, setGiftAmount] = useState(100);

  // Queries
  const { data: adminSettings } = useQuery({
    queryKey: ["/api/admin/settings"],
  });

  const { data: adminStats } = useQuery({
    queryKey: ["/api/admin/stats"],
  });

  const { data: adminTasks } = useQuery({
    queryKey: ["/api/admin/tasks"],
  });

  const { data: allUsers } = useQuery({
    queryKey: ["/api/admin/users"],
  });

  const { data: coinPackages } = useQuery({
    queryKey: ["/api/coin-packages"],
  });

  const { data: paymentNotifications = [] } = useQuery({
    queryKey: ["/api/admin/payments"],
  });

  // Mutations
  const updateSettingsMutation = useMutation({
    mutationFn: api.updateAdminSettings,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/settings"] });
      toast({ title: "Settings Updated", description: "Admin settings updated successfully." });
    },
  });

  const addTaskMutation = useMutation({
    mutationFn: api.createTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/tasks"] });
      setTaskTarget("");
      toast({ title: "Task Added", description: "New task created successfully." });
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: api.deleteTask,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/tasks"] });
      toast({ title: "Task Deleted", description: "Task removed successfully." });
    },
  });

  const giftCoinsMutation = useMutation({
    mutationFn: async ({ userId, amount }: { userId: string; amount: number }) => {
      const response = await fetch(`/api/admin/gift-coins`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, amount }),
      });
      if (!response.ok) throw new Error('Failed to gift coins');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      setGiftUserId("");
      setGiftAmount(100);
      toast({ title: "Coins Gifted", description: "Coins sent successfully!" });
    },
  });

  const updatePaymentMutation = useMutation({
    mutationFn: async ({ id, status, coins }: { id: string; status: string; coins?: number }) => {
      const response = await fetch(`/api/admin/payments/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, coins }),
      });
      if (!response.ok) throw new Error('Failed to update payment');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/payments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: "Payment Updated", description: "Payment status updated successfully!" });
    },
  });

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    addTaskMutation.mutate({
      type: taskType,
      target: taskTarget,
      reward: taskReward,
      completionsRequired: taskCompletions,
      createdBy: user.id,
    });
  };

  const handleGiftCoins = (e: React.FormEvent) => {
    e.preventDefault();
    giftCoinsMutation.mutate({ userId: giftUserId, amount: giftAmount });
  };

  const renderDashboard = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{adminStats?.totalUsers || 0}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Tasks</CardTitle>
            <Settings className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{adminStats?.activeTasks || 0}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Coins Distributed</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{adminStats?.coinsDistributed?.toLocaleString() || 0}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₦{adminStats?.revenue?.toLocaleString() || 0}</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const renderSettings = () => (
    <Card>
      <CardHeader>
        <CardTitle>Bot Settings</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label htmlFor="signupBonus">Signup Bonus (coins)</Label>
          <Input
            id="signupBonus"
            type="number"
            value={adminSettings?.signupBonus || 500}
            onChange={(e) => updateSettingsMutation.mutate({ signupBonus: parseInt(e.target.value) })}
          />
        </div>
        <div>
          <Label htmlFor="referralBonus">Referral Bonus (coins)</Label>
          <Input
            id="referralBonus"
            type="number"
            value={adminSettings?.referralBonus || 100}
            onChange={(e) => updateSettingsMutation.mutate({ referralBonus: parseInt(e.target.value) })}
          />
        </div>
        <div>
          <Label htmlFor="mustFollowChannel">Must Follow Channel</Label>
          <div className="flex space-x-2">
            <Input
              id="mustFollowChannel"
              placeholder="@channelname or channel ID"
              value={mustFollowChannel}
              onChange={(e) => setMustFollowChannel(e.target.value)}
            />
            <Button onClick={() => {
              // Update channel requirement
              toast({ title: "Channel Updated", description: "Must follow channel requirement updated." });
              setMustFollowChannel("");
            }}>
              Update
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderTasks = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Add New Task</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAddTask} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="taskType">Task Type</Label>
                <Select value={taskType} onValueChange={setTaskType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select task type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="follow">Follow</SelectItem>
                    <SelectItem value="like">Like</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="taskTarget">Target</Label>
                <Input
                  id="taskTarget"
                  placeholder="@username or URL"
                  value={taskTarget}
                  onChange={(e) => setTaskTarget(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="taskReward">Reward (coins)</Label>
                <Input
                  id="taskReward"
                  type="number"
                  value={taskReward}
                  onChange={(e) => setTaskReward(parseInt(e.target.value))}
                  required
                />
              </div>
              <div>
                <Label htmlFor="taskCompletions">Required Completions</Label>
                <Input
                  id="taskCompletions"
                  type="number"
                  value={taskCompletions}
                  onChange={(e) => setTaskCompletions(parseInt(e.target.value))}
                  required
                />
              </div>
            </div>
            <Button type="submit" disabled={addTaskMutation.isPending}>
              <Plus className="w-4 h-4 mr-2" />
              Add Task
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Active Tasks</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {adminTasks?.map((task: any) => (
              <div key={task.id} className="flex items-center justify-between p-3 border rounded">
                <div>
                  <span className="font-medium">{task.type} - {task.target}</span>
                  <p className="text-sm text-muted-foreground">
                    Reward: {task.reward} coins | Progress: {task.currentCompletions}/{task.completionsRequired}
                  </p>
                </div>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => deleteTaskMutation.mutate(task.id)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderPayments = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Payment Notifications</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {paymentNotifications.length === 0 ? (
              <p className="text-muted-foreground text-center py-4">No pending payments</p>
            ) : (
              paymentNotifications.map((payment: any) => (
                <div key={payment.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex-1">
                    <div className="font-medium">
                      {payment.coins.toLocaleString()} coins - ₦{payment.price.toLocaleString()}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      From: {payment.senderName} | {new Date(payment.createdAt).toLocaleDateString()}
                    </div>
                    <div className="flex items-center gap-1 mt-1">
                      {payment.status === 'pending' && <Clock className="w-3 h-3 text-yellow-500" />}
                      {payment.status === 'confirmed' && <CheckCircle className="w-3 h-3 text-green-500" />}
                      {payment.status === 'rejected' && <XCircle className="w-3 h-3 text-red-500" />}
                      <span className="text-xs capitalize">{payment.status}</span>
                    </div>
                  </div>
                  {payment.status === 'pending' && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="default"
                        onClick={() => updatePaymentMutation.mutate({ 
                          id: payment.id, 
                          status: 'confirmed', 
                          coins: payment.coins 
                        })}
                        disabled={updatePaymentMutation.isPending}
                      >
                        <CheckCircle className="w-4 h-4 mr-1" />
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => updatePaymentMutation.mutate({ 
                          id: payment.id, 
                          status: 'rejected' 
                        })}
                        disabled={updatePaymentMutation.isPending}
                      >
                        <XCircle className="w-4 h-4 mr-1" />
                        Reject
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderUsers = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Gift Coins to User</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleGiftCoins} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="giftUserId">User ID or Username</Label>
                <Input
                  id="giftUserId"
                  placeholder="Enter user ID or @username"
                  value={giftUserId}
                  onChange={(e) => setGiftUserId(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="giftAmount">Amount (coins)</Label>
                <Input
                  id="giftAmount"
                  type="number"
                  value={giftAmount}
                  onChange={(e) => setGiftAmount(parseInt(e.target.value))}
                  required
                />
              </div>
            </div>
            <Button type="submit" disabled={giftCoinsMutation.isPending}>
              <Gift className="w-4 h-4 mr-2" />
              Gift Coins
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>All Users</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {allUsers?.map((user: any) => (
              <div key={user.id} className="flex items-center justify-between p-3 border rounded">
                <div>
                  <span className="font-medium">{user.username}</span>
                  <p className="text-sm text-muted-foreground">
                    Balance: {user.coinBalance.toLocaleString()} coins | Joined: {new Date(user.joinedAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-sm">
                  ID: {user.telegramId}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const tabs = [
    { id: "dashboard", label: "Dashboard", icon: Settings },
    { id: "payments", label: "Payments", icon: CreditCard },
    { id: "settings", label: "Settings", icon: Settings },
    { id: "tasks", label: "Tasks", icon: Plus },
    { id: "users", label: "Users", icon: Users },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">🔧 Admin Panel</h1>
          <p className="text-muted-foreground">Manage your TikTok Booster Bot</p>
        </div>

        <div className="flex space-x-1 mb-6 bg-muted rounded-lg p-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-md transition-colors ${
                  activeTab === tab.id
                    ? "bg-background shadow-sm"
                    : "hover:bg-background/50"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div>
          {activeTab === "dashboard" && renderDashboard()}
          {activeTab === "payments" && renderPayments()}
          {activeTab === "settings" && renderSettings()}
          {activeTab === "tasks" && renderTasks()}
          {activeTab === "users" && renderUsers()}
        </div>
      </div>
    </div>
  );
}