import { useQuery } from "@tanstack/react-query";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import StatCard from "@/components/dashboard/StatCard";
import ActivityChart from "@/components/dashboard/ActivityChart";
import PerformanceChart from "@/components/dashboard/PerformanceChart";
import UserDistributionChart from "@/components/dashboard/UserDistributionChart";
import CompletionRateChart from "@/components/dashboard/CompletionRateChart";
import ScoreDistributionChart from "@/components/dashboard/ScoreDistributionChart";
import RecentActivity from "@/components/dashboard/RecentActivity";
import PopularQuizzes from "@/components/dashboard/PopularQuizzes";
import { LightbulbIcon, UsersIcon, ActivityIcon, ZapIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Dashboard() {
  const { toast } = useToast();
  
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['/api/stats/dashboard'],
    retry: 1,
    onError: () => {
      toast({
        title: "Error loading dashboard data",
        description: "There was a problem fetching the dashboard statistics.",
        variant: "destructive"
      });
    }
  });

  if (error) {
    console.error("Dashboard data fetch error:", error);
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <Sidebar />
      
      <main className="flex-1 md:ml-64 bg-gray-100 min-h-screen">
        <Header title="Dashboard" />
        
        <div className="py-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-6">
              <StatCard 
                title="Total Quizzes"
                value={isLoading ? "-" : stats?.totalQuizzes.toString() || "0"}
                icon={<LightbulbIcon />}
                change={8}
                changeType="increase"
                color="primary"
              />
              <StatCard 
                title="Active Users"
                value={isLoading ? "-" : stats?.totalUsers.toString() || "0"}
                icon={<UsersIcon />}
                change={12}
                changeType="increase"
                color="secondary"
              />
              <StatCard 
                title="Quiz Attempts"
                value={isLoading ? "-" : stats?.totalAttempts.toString() || "0"}
                icon={<ActivityIcon />}
                change={18}
                changeType="increase"
                color="accent"
              />
              <StatCard 
                title="Avg. Score"
                value={isLoading ? "-" : `${stats?.averageScore || 0}%`}
                icon={<ZapIcon />}
                change={3}
                changeType="decrease"
                color="info"
              />
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <ActivityChart 
                isLoading={isLoading} 
                data={stats?.quizByDate || []} 
              />
              <PerformanceChart 
                isLoading={isLoading} 
                data={stats?.topQuizzes || []} 
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <UserDistributionChart 
                isLoading={isLoading} 
                data={stats?.userDistribution || []} 
              />
              <CompletionRateChart 
                isLoading={isLoading} 
                data={stats?.completionRate || []} 
              />
              <ScoreDistributionChart 
                isLoading={isLoading} 
                data={stats?.scoreDistribution || []} 
              />
            </div>

            {/* Recent Activity / Quizzes */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <RecentActivity 
                isLoading={isLoading} 
                data={stats?.recentActivity || []} 
                className="col-span-2" 
              />
              <PopularQuizzes 
                isLoading={isLoading} 
                data={stats?.topQuizzes || []} 
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
