import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { FileTextIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PopularQuizProps {
  isLoading: boolean;
  data: Array<{
    id: number;
    title: string;
    attemptCount: number;
    averageScore: number;
    status: string;
  }>;
}

export default function PopularQuizzes({ isLoading, data }: PopularQuizProps) {
  const getIconColor = (index: number) => {
    const colors = ['primary', 'secondary', 'accent', 'info', 'danger'];
    return colors[index % colors.length];
  };

  return (
    <Card className="bg-white shadow-sm rounded-lg">
      <CardContent className="p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-medium text-gray-900">Popular Quizzes</h2>
          <a href="#" className="text-sm font-medium text-primary hover:text-primary-dark">View all</a>
        </div>
        
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="w-full h-[72px]" />
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {data.map((quiz, index) => (
              <div key={quiz.id} className="flex items-center p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className={cn(
                  "flex-shrink-0 h-10 w-10 rounded-lg flex items-center justify-center",
                  `bg-${getIconColor(index)}/10`
                )}>
                  <FileTextIcon className={cn(
                    "h-6 w-6",
                    `text-${getIconColor(index)}`
                  )} />
                </div>
                <div className="ml-4 flex-1">
                  <h3 className="text-sm font-medium text-gray-900">{quiz.title}</h3>
                  <div className="mt-1 flex items-center">
                    <div className="text-xs text-gray-500">{quiz.attemptCount} attempts</div>
                    <span className="mx-2 text-gray-300">•</span>
                    <div className="text-xs text-gray-500">Avg. score: {quiz.averageScore}%</div>
                  </div>
                </div>
                <div className="ml-2">
                  <div className={cn(
                    "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
                    quiz.status === 'active' 
                      ? "bg-green-100 text-green-800" 
                      : "bg-gray-100 text-gray-800"
                  )}>
                    {quiz.status === 'active' ? 'Active' : 'Draft'}
                  </div>
                </div>
              </div>
            ))}
            
            {data.length === 0 && (
              <div className="text-center py-6 text-sm text-gray-500">
                No quizzes available
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
