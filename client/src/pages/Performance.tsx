import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { AttemptWithDetails, Quiz } from "@shared/schema";
import UserAvatar from "@/components/common/UserAvatar";
import { formatDistanceToNow } from "date-fns";
import { Bar, Line } from "recharts";
import { 
  BarChart,
  AreaChart, 
  Area, 
  CartesianGrid, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  ResponsiveContainer
} from "recharts";

// Sample data for performance over time
const performanceData = [
  { month: 'Jan', avgScore: 68, attempts: 32 },
  { month: 'Feb', avgScore: 72, attempts: 45 },
  { month: 'Mar', avgScore: 75, attempts: 56 },
  { month: 'Apr', avgScore: 73, attempts: 48 },
  { month: 'May', avgScore: 78, attempts: 52 },
  { month: 'Jun', avgScore: 80, attempts: 61 },
  { month: 'Jul', avgScore: 82, attempts: 67 }
];

// Sample data for quiz completion rates
const completionData = [
  { name: 'JavaScript Fundamentals', completed: 85, abandoned: 15 },
  { name: 'CSS Flexbox & Grid', completed: 78, abandoned: 22 },
  { name: 'React Fundamentals', completed: 92, abandoned: 8 },
  { name: 'Node.js Basics', completed: 65, abandoned: 35 },
  { name: 'Git & GitHub', completed: 70, abandoned: 30 }
];

export default function Performance() {
  const { toast } = useToast();
  const [period, setPeriod] = useState("6months");
  const [userFilter, setUserFilter] = useState("all");
  const [view, setView] = useState("overview");
  
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['/api/stats/dashboard'],
    retry: 1,
    onError: () => {
      toast({
        title: "Error loading performance data",
        description: "There was a problem fetching the performance statistics.",
        variant: "destructive"
      });
    }
  });

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <Sidebar />
      
      <main className="flex-1 md:ml-64 bg-gray-100 min-h-screen">
        <Header title="Performance" />
        
        <div className="py-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-6 flex flex-col md:flex-row justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Performance Analytics</h2>
                <p className="text-gray-500">Monitor quiz performance and user progress metrics</p>
              </div>
              
              <div className="flex flex-col md:flex-row gap-3">
                <Select value={period} onValueChange={setPeriod}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Select time period" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="30days">Last 30 Days</SelectItem>
                    <SelectItem value="3months">Last 3 Months</SelectItem>
                    <SelectItem value="6months">Last 6 Months</SelectItem>
                    <SelectItem value="1year">Last Year</SelectItem>
                    <SelectItem value="all">All Time</SelectItem>
                  </SelectContent>
                </Select>
                
                <Select value={userFilter} onValueChange={setUserFilter}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Select user group" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Users</SelectItem>
                    <SelectItem value="students">Students</SelectItem>
                    <SelectItem value="teachers">Teachers</SelectItem>
                    <SelectItem value="administrators">Administrators</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <Tabs value={view} onValueChange={setView} className="mb-6">
              <TabsList>
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="quizzes">Quiz Performance</TabsTrigger>
                <TabsTrigger value="users">User Performance</TabsTrigger>
              </TabsList>
            </Tabs>
            
            <TabsContent value="overview" className="space-y-6 mt-0">
              {/* Performance Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card>
                  <CardContent className="p-6">
                    <div className="space-y-2">
                      <p className="text-sm text-gray-500">Average Score</p>
                      <h3 className="text-3xl font-bold">{isLoading ? <Skeleton className="h-9 w-16" /> : `${stats?.averageScore || 0}%`}</h3>
                      <div className="flex items-center text-green-500 text-sm">
                        <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M5.293 9.707a1 1 0 010-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L11 7.414V15a1 1 0 11-2 0V7.414L6.707 9.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
                        </svg>
                        5% from last period
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-6">
                    <div className="space-y-2">
                      <p className="text-sm text-gray-500">Quiz Attempts</p>
                      <h3 className="text-3xl font-bold">{isLoading ? <Skeleton className="h-9 w-16" /> : stats?.totalAttempts || 0}</h3>
                      <div className="flex items-center text-green-500 text-sm">
                        <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M5.293 9.707a1 1 0 010-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L11 7.414V15a1 1 0 11-2 0V7.414L6.707 9.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
                        </svg>
                        12% from last period
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-6">
                    <div className="space-y-2">
                      <p className="text-sm text-gray-500">Completion Rate</p>
                      <h3 className="text-3xl font-bold">{isLoading ? <Skeleton className="h-9 w-16" /> : stats ? 
                        Math.round((stats.completionRate[0].count / (stats.completionRate[0].count + stats.completionRate[1].count)) * 100) : 0}%
                      </h3>
                      <div className="flex items-center text-red-500 text-sm">
                        <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M14.707 10.293a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 111.414-1.414L9 12.586V5a1 1 0 012 0v7.586l2.293-2.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        2% from last period
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-6">
                    <div className="space-y-2">
                      <p className="text-sm text-gray-500">Active Users</p>
                      <h3 className="text-3xl font-bold">{isLoading ? <Skeleton className="h-9 w-16" /> : stats?.totalUsers || 0}</h3>
                      <div className="flex items-center text-green-500 text-sm">
                        <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M5.293 9.707a1 1 0 010-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L11 7.414V15a1 1 0 11-2 0V7.414L6.707 9.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
                        </svg>
                        8% from last period
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              {/* Performance Over Time Chart */}
              <Card>
                <CardHeader>
                  <CardTitle>Performance Over Time</CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <Skeleton className="h-[400px] w-full" />
                  ) : (
                    <div className="h-[400px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={performanceData}
                          margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                        >
                          <defs>
                            <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.8}/>
                              <stop offset="95%" stopColor="#4F46E5" stopOpacity={0.1}/>
                            </linearGradient>
                            <linearGradient id="colorAttempts" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#059669" stopOpacity={0.8}/>
                              <stop offset="95%" stopColor="#059669" stopOpacity={0.1}/>
                            </linearGradient>
                          </defs>
                          <XAxis dataKey="month" />
                          <YAxis yAxisId="left" orientation="left" stroke="#4F46E5" />
                          <YAxis yAxisId="right" orientation="right" stroke="#059669" />
                          <CartesianGrid strokeDasharray="3 3" />
                          <Tooltip />
                          <Legend />
                          <Area 
                            yAxisId="left"
                            type="monotone" 
                            dataKey="avgScore" 
                            name="Average Score (%)" 
                            stroke="#4F46E5" 
                            fillOpacity={1} 
                            fill="url(#colorScore)" 
                          />
                          <Area 
                            yAxisId="right"
                            type="monotone" 
                            dataKey="attempts" 
                            name="Attempts" 
                            stroke="#059669" 
                            fillOpacity={1} 
                            fill="url(#colorAttempts)" 
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </CardContent>
              </Card>
              
              {/* Quiz Completion Rates */}
              <Card>
                <CardHeader>
                  <CardTitle>Quiz Completion Rates</CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <Skeleton className="h-[350px] w-full" />
                  ) : (
                    <div className="h-[350px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={completionData}
                          margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                          layout="vertical"
                        >
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis type="number" domain={[0, 100]} />
                          <YAxis type="category" dataKey="name" width={150} />
                          <Tooltip formatter={(value) => [`${value}%`, '']} />
                          <Legend />
                          <Bar dataKey="completed" name="Completed" stackId="a" fill="#059669" />
                          <Bar dataKey="abandoned" name="Abandoned" stackId="a" fill="#DC2626" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="quizzes" className="space-y-6 mt-0">
              <Card>
                <CardHeader>
                  <CardTitle>Quiz Performance Metrics</CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <div className="space-y-4">
                      {[...Array(5)].map((_, i) => (
                        <Skeleton key={i} className="h-16 w-full" />
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {stats?.topQuizzes?.map(quiz => (
                        <div key={quiz.id} className="border rounded-lg p-4">
                          <div className="flex justify-between mb-2">
                            <h3 className="font-medium">{quiz.title}</h3>
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              quiz.status === 'active' 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-gray-100 text-gray-800'
                            }`}>
                              {quiz.status}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
                            <div>
                              <p className="text-sm text-gray-500">Attempts</p>
                              <p className="text-xl font-semibold">{quiz.attemptCount}</p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-500">Average Score</p>
                              <p className="text-xl font-semibold">{quiz.averageScore}%</p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-500">Passing Rate</p>
                              <p className="text-xl font-semibold">{
                                // Simulate a passing rate based on average score - this would ideally come from the API
                                Math.round(quiz.averageScore >= 70 ? quiz.averageScore : quiz.averageScore * 0.8)}%
                              </p>
                            </div>
                          </div>
                          <div className="mt-4">
                            <p className="text-sm text-gray-500 mb-1">Score Distribution</p>
                            <div className="w-full bg-gray-200 rounded-full h-2.5">
                              <div className="bg-green-600 h-2.5 rounded-full" style={{ width: `${quiz.averageScore}%` }}></div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="users" className="space-y-6 mt-0">
              <Card>
                <CardHeader>
                  <CardTitle>Top Performing Users</CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <div className="space-y-4">
                      {[...Array(5)].map((_, i) => (
                        <Skeleton key={i} className="h-16 w-full" />
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="border rounded-lg p-4">
                        <div className="flex items-center">
                          <UserAvatar
                            name="Sarah Chen"
                            src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80" 
                            size="md"
                          />
                          <div className="ml-4">
                            <h3 className="font-medium">Sarah Chen</h3>
                            <p className="text-sm text-gray-500">Student</p>
                          </div>
                          <div className="ml-auto">
                            <div className="text-right">
                              <p className="text-sm text-gray-500">Average Score</p>
                              <p className="text-xl font-semibold text-green-600">92%</p>
                            </div>
                          </div>
                        </div>
                        <div className="mt-4">
                          <p className="text-sm text-gray-500 mb-1">Performance</p>
                          <div className="w-full bg-gray-200 rounded-full h-2.5">
                            <div className="bg-green-600 h-2.5 rounded-full" style={{ width: '92%' }}></div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="border rounded-lg p-4">
                        <div className="flex items-center">
                          <UserAvatar
                            name="Michael Foster"
                            src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80" 
                            size="md"
                          />
                          <div className="ml-4">
                            <h3 className="font-medium">Michael Foster</h3>
                            <p className="text-sm text-gray-500">Student</p>
                          </div>
                          <div className="ml-auto">
                            <div className="text-right">
                              <p className="text-sm text-gray-500">Average Score</p>
                              <p className="text-xl font-semibold text-green-600">78%</p>
                            </div>
                          </div>
                        </div>
                        <div className="mt-4">
                          <p className="text-sm text-gray-500 mb-1">Performance</p>
                          <div className="w-full bg-gray-200 rounded-full h-2.5">
                            <div className="bg-green-600 h-2.5 rounded-full" style={{ width: '78%' }}></div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="border rounded-lg p-4">
                        <div className="flex items-center">
                          <UserAvatar
                            name="Robert Wilson"
                            src="https://images.unsplash.com/photo-1599566150163-29194dcaad36?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80" 
                            size="md"
                          />
                          <div className="ml-4">
                            <h3 className="font-medium">Robert Wilson</h3>
                            <p className="text-sm text-gray-500">Student</p>
                          </div>
                          <div className="ml-auto">
                            <div className="text-right">
                              <p className="text-sm text-gray-500">Average Score</p>
                              <p className="text-xl font-semibold text-yellow-600">65%</p>
                            </div>
                          </div>
                        </div>
                        <div className="mt-4">
                          <p className="text-sm text-gray-500 mb-1">Performance</p>
                          <div className="w-full bg-gray-200 rounded-full h-2.5">
                            <div className="bg-yellow-500 h-2.5 rounded-full" style={{ width: '65%' }}></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </div>
        </div>
      </main>
    </div>
  );
}
