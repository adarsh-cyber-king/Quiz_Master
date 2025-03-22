import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { insertQuizSchema } from "@shared/schema";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Extend the schema with validation
const createQuizSchema = insertQuizSchema.extend({
  title: z.string().min(3, "Title must be at least 3 characters"),
  description: z.string().optional(),
  timeLimit: z.coerce.number().min(1, "Time limit must be at least 1 minute").optional(),
  passingScore: z.coerce.number().min(0, "Passing score must be at least 0").max(100, "Passing score must be at most 100").optional(),
});

type CreateQuizFormValues = z.infer<typeof createQuizSchema>;

export default function CreateQuiz() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [tab, setTab] = useState("basic");
  
  // Define form
  const form = useForm<CreateQuizFormValues>({
    resolver: zodResolver(createQuizSchema),
    defaultValues: {
      title: "",
      description: "",
      createdBy: 1, // Hardcoded for now, would come from auth context
      status: "draft",
      timeLimit: 30,
      passingScore: 70,
    },
  });

  // Create quiz mutation
  const createQuizMutation = useMutation({
    mutationFn: async (data: CreateQuizFormValues) => {
      const response = await apiRequest("POST", "/api/quizzes", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Quiz created successfully",
        description: "Your quiz has been created. You can now add questions.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/quizzes'] });
      navigate("/quizzes");
    },
    onError: (error) => {
      toast({
        title: "Failed to create quiz",
        description: error.message || "There was an error creating your quiz.",
        variant: "destructive",
      });
    },
  });

  // Form submission handler
  function onSubmit(data: CreateQuizFormValues) {
    createQuizMutation.mutate(data);
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <Sidebar />
      
      <main className="flex-1 md:ml-64 bg-gray-100 min-h-screen">
        <Header title="Create Quiz" />
        
        <div className="py-6">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl font-bold">Create a New Quiz</CardTitle>
              </CardHeader>
              
              <CardContent>
                <Tabs value={tab} onValueChange={setTab}>
                  <TabsList className="mb-6">
                    <TabsTrigger value="basic">Basic Information</TabsTrigger>
                    <TabsTrigger value="settings">Settings</TabsTrigger>
                  </TabsList>
                  
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                      <TabsContent value="basic" className="space-y-6">
                        <FormField
                          control={form.control}
                          name="title"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Quiz Title</FormLabel>
                              <FormControl>
                                <Input placeholder="Enter quiz title" {...field} />
                              </FormControl>
                              <FormDescription>
                                Give your quiz a descriptive title.
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="description"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Description</FormLabel>
                              <FormControl>
                                <Textarea 
                                  placeholder="Enter quiz description" 
                                  className="resize-none min-h-[120px]" 
                                  {...field} 
                                />
                              </FormControl>
                              <FormDescription>
                                Provide a description of what this quiz covers.
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </TabsContent>
                      
                      <TabsContent value="settings" className="space-y-6">
                        <FormField
                          control={form.control}
                          name="timeLimit"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Time Limit (minutes)</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  min="1" 
                                  placeholder="Enter time limit" 
                                  {...field} 
                                />
                              </FormControl>
                              <FormDescription>
                                Set a time limit for this quiz. Leave empty for no time limit.
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="passingScore"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Passing Score (%)</FormLabel>
                              <FormControl>
                                <Input 
                                  type="number" 
                                  min="0" 
                                  max="100" 
                                  placeholder="Enter passing score" 
                                  {...field} 
                                />
                              </FormControl>
                              <FormDescription>
                                Set a passing score percentage for this quiz.
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="status"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                              <div className="space-y-0.5">
                                <FormLabel className="text-base">Active Status</FormLabel>
                                <FormDescription>
                                  Make this quiz available to users.
                                </FormDescription>
                              </div>
                              <FormControl>
                                <Switch
                                  checked={field.value === "active"}
                                  onCheckedChange={(checked) => {
                                    field.onChange(checked ? "active" : "draft");
                                  }}
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                      </TabsContent>
                      
                      <div className="flex justify-end space-x-4">
                        <Button type="button" variant="outline" onClick={() => navigate("/quizzes")}>
                          Cancel
                        </Button>
                        {tab === "basic" ? (
                          <Button type="button" onClick={() => setTab("settings")}>
                            Next
                          </Button>
                        ) : (
                          <Button type="submit" disabled={createQuizMutation.isPending}>
                            {createQuizMutation.isPending ? "Creating..." : "Create Quiz"}
                          </Button>
                        )}
                      </div>
                    </form>
                  </Form>
                </Tabs>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
