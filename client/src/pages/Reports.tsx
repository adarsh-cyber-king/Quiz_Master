import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { AttemptWithDetails, Quiz } from "@shared/schema";
import ActivityChart from "@/components/dashboard/ActivityChart";
import PerformanceChart from "@/components/dashboard/PerformanceChart";
import ScoreDistributionChart from "@/components/dashboard/ScoreDistributionChart";
import { useStats } from "@/hooks/useStats";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import UserAvatar from "@/components/common/UserAvatar";
import { formatDistanceToNow } from "date-fns";

export default function Reports() {
  const { toast } = useToast();
  const [reportType, setReportType] = useState("summary");
  const [quizFilter, setQuizFilter] = useState("all");
  
  const { stats, isLoading, error } = useStats();
  
  const { data: quizzes } = useQuery<Quiz[]>({
    queryKey: ['/api/quizzes'],
    onError: () => {
      toast({
        title: "Error loading quizzes",
        description: "Failed to fetch quiz data for reports.",
        variant: "destructive"
      });
    }
  });
  
  const formatDate = (date: Date | string) => {
    try {
      const parsedDate = typeof date === 'string' ? new Date(date) : date;
      return formatDistanceToNow(parsedDate, { addSuffix: true });
    } catch (error) {
      return 'unknown time';
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <Sidebar />
      
      <main className="flex-1 md:ml-64 bg-gray-100 min-h-screen">
        <Header title="Reports" />
        
        <div className="py-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-6">
              {/* Report Type Selection */}
              <Card>
                <CardContent className="pt-6">
                  <div className="flex flex-col md:flex-row md:items-center gap-4 justify-between">
                    <div>
                      <h2 className="text-lg font-medium mb-2">Report Types</h2>
                      <Tabs defaultValue="summary" value={reportType} onValueChange={setReportType}>
                        <TabsList>
                          <TabsTrigger value="summary">Summary</TabsTrigger>
                          <TabsTrigger value="activity">Activity</TabsTrigger>
                          <TabsTrigger value="performance">Performance</TabsTrigger>
                          <TabsTrigger value="users">User Analysis</TabsTrigger>
                        </TabsList>
                      </Tabs>
                    </div>
                    
                    <div className="min-w-[200px]">
                      <h2 className="text-sm text-gray-500 mb-2">Filter by Quiz</h2>
                      <Select value={quizFilter} onValueChange={setQuizFilter}>
                        <SelectTrigger>
                          <SelectValue placeholder="All Quizzes" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Quizzes</SelectItem>
                          {quizzes?.map(quiz => (
                            <SelectItem key={quiz.id} value={quiz.id.toString()}>{quiz.title}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              {/* Summary Report */}
              <TabsContent value="summary" className="space-y-6 mt-0">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <ActivityChart 
                    isLoading={isLoading} 
                    data={stats?.quizByDate || []} 
                  />
                  <PerformanceChart 
                    isLoading={isLoading} 
                    data={stats?.topQuizzes || []} 
                  />
                </div>
                
                <Card>
                  <CardHeader>
                    <CardTitle>Quiz Overview</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {isLoading ? (
                      <div className="space-y-2">
                        {[...Array(5)].map((_, i) => (
                          <Skeleton key={i} className="h-12 w-full" />
                        ))}
                      </div>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Quiz Name</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Attempts</TableHead>
                            <TableHead>Avg. Score</TableHead>
                            <TableHead>Completion Rate</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {stats?.topQuizzes?.map(quiz => (
                            <TableRow key={quiz.id}>
                              <TableCell className="font-medium">{quiz.title}</TableCell>
                              <TableCell>
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                  quiz.status === 'active' 
                                    ? 'bg-green-100 text-green-800' 
                                    : 'bg-gray-100 text-gray-800'
                                }`}>
                                  {quiz.status}
                                </span>
                              </TableCell>
                              <TableCell>{quiz.attemptCount}</TableCell>
                              <TableCell>{quiz.averageScore}%</TableCell>
                              <TableCell>{
                                Math.round((stats?.completionRate[0].count / 
                                (stats?.completionRate[0].count + stats?.completionRate[1].count)) * 100)
                              }%</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
              
              {/* Activity Report */}
              <TabsContent value="activity" className="space-y-6 mt-0">
                <ActivityChart 
                  isLoading={isLoading} 
                  data={stats?.quizByDate || []} 
                />
                
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Activity</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {isLoading ? (
                      <div className="space-y-2">
                        {[...Array(5)].map((_, i) => (
                          <Skeleton key={i} className="h-12 w-full" />
                        ))}
                      </div>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>User</TableHead>
                            <TableHead>Quiz</TableHead>
                            <TableHead>Score</TableHead>
                            <TableHead>Time</TableHead>
                            <TableHead>Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {stats?.recentActivity?.map((activity, index) => (
                            <TableRow key={index}>
                              <TableCell>
                                <div className="flex items-center">
                                  <UserAvatar
                                    name={activity.user.name}
                                    src={activity.user.avatarUrl} 
                                    size="sm"
                                  />
                                  <span className="ml-2">{activity.user.name}</span>
                                </div>
                              </TableCell>
                              <TableCell>{activity.quiz.title}</TableCell>
                              <TableCell>{activity.score !== undefined ? `${activity.score}%` : '-'}</TableCell>
                              <TableCell>{formatDate(activity.startedAt)}</TableCell>
                              <TableCell>
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                  activity.status === 'completed' 
                                    ? 'bg-green-100 text-green-800' 
                                    : 'bg-yellow-100 text-yellow-800'
                                }`}>
                                  {activity.status === 'completed' ? 'Completed' : 'In Progress'}
                                </span>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
              
              {/* Performance Report */}
              <TabsContent value="performance" className="space-y-6 mt-0">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <PerformanceChart 
                    isLoading={isLoading} 
                    data={stats?.topQuizzes || []} 
                  />
                  <ScoreDistributionChart 
                    isLoading={isLoading} 
                    data={stats?.scoreDistribution || []} 
                  />
                </div>
                
                <Card>
                  <CardHeader>
                    <CardTitle>Performance Analytics</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                      <div className="bg-white p-4 rounded-lg border">
                        <h3 className="text-sm text-gray-500 mb-2">Average Score</h3>
                        <p className="text-3xl font-bold">{stats?.averageScore || 0}%</p>
                      </div>
                      <div className="bg-white p-4 rounded-lg border">
                        <h3 className="text-sm text-gray-500 mb-2">Completion Rate</h3>
                        <p className="text-3xl font-bold">{
                          stats ? Math.round((stats.completionRate[0].count / 
                          (stats.completionRate[0].count + stats.completionRate[1].count)) * 100) : 0
                        }%</p>
                      </div>
                      <div className="bg-white p-4 rounded-lg border">
                        <h3 className="text-sm text-gray-500 mb-2">Total Attempts</h3>
                        <p className="text-3xl font-bold">{stats?.totalAttempts || 0}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
              
              {/* User Analysis */}
              <TabsContent value="users" className="space-y-6 mt-0">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Card className="md:col-span-2">
                    <CardHeader>
                      <CardTitle>User Performance</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {isLoading ? (
                        <Skeleton className="h-[300px] w-full" />
                      ) : (
                        <div className="h-[300px]">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>User</TableHead>
                                <TableHead>Role</TableHead>
                                <TableHead>Quizzes Taken</TableHead>
                                <TableHead>Avg. Score</TableHead>
                                <TableHead>Completion Rate</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {/* This would ideally come from a user stats endpoint */}
                              <TableRow>
                                <TableCell>
                                  <div className="flex items-center">
                                    <UserAvatar
                                      name="Sarah Chen"
                                      src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80" 
                                      size="sm"
                                    />
                                    <span className="ml-2">Sarah Chen</span>
                                  </div>
                                </TableCell>
                                <TableCell>Student</TableCell>
                                <TableCell>4</TableCell>
                                <TableCell>92%</TableCell>
                                <TableCell>100%</TableCell>
                              </TableRow>
                              <TableRow>
                                <TableCell>
                                  <div className="flex items-center">
                                    <UserAvatar
                                      name="Michael Foster"
                                      src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80" 
                                      size="sm"
                                    />
                                    <span className="ml-2">Michael Foster</span>
                                  </div>
                                </TableCell>
                                <TableCell>Student</TableCell>
                                <TableCell>3</TableCell>
                                <TableCell>78%</TableCell>
                                <TableCell>100%</TableCell>
                              </TableRow>
                              <TableRow>
                                <TableCell>
                                  <div className="flex items-center">
                                    <UserAvatar
                                      name="Robert Wilson"
                                      src="https://images.unsplash.com/photo-1599566150163-29194dcaad36?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80" 
                                      size="sm"
                                    />
                                    <span className="ml-2">Robert Wilson</span>
                                  </div>
                                </TableCell>
                                <TableCell>Student</TableCell>
                                <TableCell>2</TableCell>
                                <TableCell>65%</TableCell>
                                <TableCell>100%</TableCell>
                              </TableRow>
                            </TableBody>
                          </Table>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader>
                      <CardTitle>User Distribution</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {isLoading ? (
                        <Skeleton className="h-[300px] w-full" />
                      ) : (
                        <div className="space-y-4">
                          {stats?.userDistribution.map(user => (
                            <div key={user.role} className="flex items-center justify-between">
                              <div>
                                <h3 className="font-medium capitalize">{user.role}s</h3>
                                <p className="text-sm text-gray-500">{user.count} users</p>
                              </div>
                              <div className="w-24 bg-gray-200 rounded-full h-2.5">
                                <div 
                                  className="bg-primary h-2.5 rounded-full" 
                                  style={{ width: `${(user.count / stats.totalUsers) * 100}%` }}
                                ></div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
