import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { DashboardStats } from "@shared/schema";

export function useStats() {
  const { toast } = useToast();

  const { 
    data: stats, 
    isLoading, 
    error, 
    refetch
  } = useQuery<DashboardStats>({
    queryKey: ['/api/stats/dashboard'],
    retry: 1,
    refetchOnWindowFocus: false,
    onError: () => {
      toast({
        title: "Error loading dashboard data",
        description: "There was a problem fetching the dashboard statistics.",
        variant: "destructive"
      });
    }
  });

  return {
    stats,
    isLoading,
    error,
    refetch
  };
}
