import { useEffect, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import Chart from 'chart.js/auto';
import { Skeleton } from '@/components/ui/skeleton';

interface UserDistributionChartProps {
  isLoading: boolean;
  data: Array<{
    role: string;
    count: number;
  }>;
}

export default function UserDistributionChart({ isLoading, data }: UserDistributionChartProps) {
  const chartRef = useRef<HTMLCanvasElement>(null);
  const chartInstance = useRef<Chart | null>(null);

  useEffect(() => {
    if (isLoading || !data || data.length === 0 || !chartRef.current) return;

    const ctx = chartRef.current.getContext('2d');
    if (!ctx) return;

    // Destroy previous chart instance
    if (chartInstance.current) {
      chartInstance.current.destroy();
    }

    // Format data for chart.js
    const labels = data.map(item => item.role.charAt(0).toUpperCase() + item.role.slice(1));
    const values = data.map(item => item.count);

    // Color arrays
    const backgroundColors = [
      'rgba(79, 70, 229, 0.7)',
      'rgba(5, 150, 105, 0.7)',
      'rgba(245, 158, 11, 0.7)'
    ].slice(0, data.length);
    
    const borderColors = [
      'rgba(79, 70, 229, 1)',
      'rgba(5, 150, 105, 1)',
      'rgba(245, 158, 11, 1)'
    ].slice(0, data.length);

    // Create new chart
    chartInstance.current = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: backgroundColors,
            borderColor: borderColors,
            borderWidth: 1
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom'
          }
        },
        cutout: '65%'
      }
    });

    return () => {
      if (chartInstance.current) {
        chartInstance.current.destroy();
      }
    };
  }, [isLoading, data]);

  return (
    <Card className="bg-white shadow-sm rounded-lg">
      <CardContent className="p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-medium text-gray-900">User Distribution</h2>
        </div>
        
        {isLoading ? (
          <div className="h-[220px] flex items-center justify-center">
            <Skeleton className="w-full h-full" />
          </div>
        ) : (
          <div className="relative h-[220px]">
            <canvas ref={chartRef} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
