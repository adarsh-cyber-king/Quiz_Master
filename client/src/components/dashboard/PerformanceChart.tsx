import { useEffect, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import Chart from 'chart.js/auto';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface PerformanceChartProps {
  isLoading: boolean;
  data: Array<{
    id: number;
    title: string;
    averageScore: number;
  }>;
}

export default function PerformanceChart({ isLoading, data }: PerformanceChartProps) {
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

    // Create color arrays
    const backgroundColors = [
      'rgba(79, 70, 229, 0.7)',
      'rgba(5, 150, 105, 0.7)',
      'rgba(245, 158, 11, 0.7)',
      'rgba(37, 99, 235, 0.7)',
      'rgba(220, 38, 38, 0.7)'
    ].slice(0, data.length);
    
    const borderColors = [
      'rgba(79, 70, 229, 1)',
      'rgba(5, 150, 105, 1)',
      'rgba(245, 158, 11, 1)',
      'rgba(37, 99, 235, 1)',
      'rgba(220, 38, 38, 1)'
    ].slice(0, data.length);

    // Create new chart
    chartInstance.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: data.map(item => item.title),
        datasets: [
          {
            label: 'Average Score (%)',
            data: data.map(item => item.averageScore),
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
            display: false
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            ticks: {
              callback: function(value) {
                return value + '%';
              }
            }
          },
          x: {
            ticks: {
              maxRotation: 45,
              minRotation: 45
            }
          }
        }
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
          <h2 className="text-lg font-medium text-gray-900">Quiz Performance</h2>
          <div className="relative">
            <Select defaultValue="top5">
              <SelectTrigger className="w-[140px] h-9 text-sm">
                <SelectValue placeholder="Select quizzes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="top5">Top 5 Quizzes</SelectItem>
                <SelectItem value="bottom5">Bottom 5 Quizzes</SelectItem>
                <SelectItem value="all">All Quizzes</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        
        {isLoading ? (
          <div className="h-[300px] flex items-center justify-center">
            <Skeleton className="w-full h-full" />
          </div>
        ) : (
          <div className="relative h-[300px]">
            <canvas ref={chartRef} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
