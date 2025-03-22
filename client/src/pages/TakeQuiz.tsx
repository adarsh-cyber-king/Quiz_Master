import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Quiz, Question, insertAttemptSchema } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircleIcon, Clock3Icon } from "lucide-react";

export default function TakeQuiz() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const quizId = parseInt(id);
  
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<{ [key: number]: any }>({});
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [attemptId, setAttemptId] = useState<number | null>(null);
  
  // Fetch quiz details
  const { data: quiz, isLoading: quizLoading } = useQuery<Quiz>({
    queryKey: [`/api/quizzes/${quizId}`],
    enabled: !isNaN(quizId),
    onError: () => {
      toast({
        title: "Error loading quiz",
        description: "The requested quiz could not be found.",
        variant: "destructive"
      });
      navigate("/quizzes");
    }
  });
  
  // Fetch quiz questions
  const { data: questions, isLoading: questionsLoading } = useQuery<Question[]>({
    queryKey: [`/api/quizzes/${quizId}/questions`],
    enabled: !isNaN(quizId),
    onError: () => {
      toast({
        title: "Error loading quiz questions",
        description: "There was a problem loading the quiz questions.",
        variant: "destructive"
      });
    }
  });
  
  // Create attempt mutation
  const createAttemptMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/attempts", data);
      return response.json();
    },
    onSuccess: (data) => {
      setAttemptId(data.id);
      if (quiz?.timeLimit) {
        setTimeLeft(quiz.timeLimit * 60);
      }
    },
    onError: (error) => {
      toast({
        title: "Failed to start quiz",
        description: error.message || "There was an error starting the quiz.",
        variant: "destructive",
      });
      navigate("/quizzes");
    },
  });
  
  // Submit attempt mutation
  const submitAttemptMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number, data: any }) => {
      const response = await apiRequest("PUT", `/api/attempts/${id}`, data);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Quiz submitted successfully",
        description: `Your score: ${data.score}%`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/stats/dashboard'] });
      navigate("/quizzes");
    },
    onError: (error) => {
      toast({
        title: "Failed to submit quiz",
        description: error.message || "There was an error submitting your quiz.",
        variant: "destructive",
      });
    },
  });
  
  // Create attempt when quiz data is loaded
  useEffect(() => {
    if (quiz && !attemptId && !createAttemptMutation.isPending) {
      createAttemptMutation.mutate({
        quizId,
        userId: 1, // Hardcoded for now, would come from auth context
        status: "in_progress",
      });
    }
  }, [quiz, attemptId, quizId, createAttemptMutation]);
  
  // Timer effect
  useEffect(() => {
    if (timeLeft === null) return;
    
    const timerInterval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null || prev <= 0) {
          clearInterval(timerInterval);
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    
    return () => clearInterval(timerInterval);
  }, [timeLeft]);
  
  // Format time left
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };
  
  // Handle answer selection
  const handleAnswerSelect = (questionId: number, answer: any) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: answer
    }));
  };
  
  // Handle navigation
  const handleNext = () => {
    if (questions && currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };
  
  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };
  
  // Handle quiz submission
  const handleSubmit = () => {
    if (!attemptId) return;
    
    const formattedAnswers = Object.keys(answers).map(key => ({
      questionId: parseInt(key),
      answer: answers[parseInt(key)]
    }));
    
    // Calculate score
    let correctCount = 0;
    if (questions) {
      questions.forEach(question => {
        const userAnswer = answers[question.id];
        if (userAnswer === question.correctAnswer) {
          correctCount++;
        }
      });
    }
    
    const score = questions && questions.length > 0
      ? Math.round((correctCount / questions.length) * 100)
      : 0;
    
    submitAttemptMutation.mutate({
      id: attemptId,
      data: {
        status: "completed",
        completedAt: new Date().toISOString(),
        score,
        answers: formattedAnswers,
      }
    });
  };
  
  const isLoading = quizLoading || questionsLoading;
  const currentQuestion = questions ? questions[currentQuestionIndex] : null;
  const progress = questions ? ((currentQuestionIndex + 1) / questions.length) * 100 : 0;
  
  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <Sidebar />
      
      <main className="flex-1 md:ml-64 bg-gray-100 min-h-screen">
        <Header title={quiz?.title || "Taking Quiz"} />
        
        <div className="py-6">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            {isLoading ? (
              <Card>
                <CardHeader>
                  <Skeleton className="h-8 w-3/4" />
                  <Skeleton className="h-4 w-1/2 mt-2" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-40 w-full" />
                </CardContent>
                <CardFooter>
                  <Skeleton className="h-10 w-24" />
                </CardFooter>
              </Card>
            ) : !questions || questions.length === 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle>No Questions Available</CardTitle>
                  <CardDescription>
                    This quiz doesn't have any questions yet.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex justify-center items-center py-12">
                  <div className="text-center">
                    <AlertCircleIcon className="mx-auto h-12 w-12 text-gray-400" />
                    <p className="mt-2 text-sm text-gray-500">
                      The quiz creator needs to add questions before you can take this quiz.
                    </p>
                  </div>
                </CardContent>
                <CardFooter className="flex justify-end">
                  <Button onClick={() => navigate("/quizzes")}>
                    Back to Quizzes
                  </Button>
                </CardFooter>
              </Card>
            ) : (
              <>
                <div className="mb-6 flex justify-between items-center">
                  <div className="space-y-1">
                    <h2 className="text-xl font-semibold">
                      Question {currentQuestionIndex + 1} of {questions.length}
                    </h2>
                    <Progress value={progress} className="w-64 h-2" />
                  </div>
                  
                  {timeLeft !== null && (
                    <div className="flex items-center space-x-2 text-amber-600">
                      <Clock3Icon className="h-5 w-5" />
                      <span className="font-medium">{formatTime(timeLeft)}</span>
                    </div>
                  )}
                </div>
                
                <Card>
                  <CardHeader>
                    <CardTitle className="text-xl">{currentQuestion?.text}</CardTitle>
                    <CardDescription>
                      Select the correct answer and click Next to continue
                    </CardDescription>
                  </CardHeader>
                  
                  <CardContent>
                    {currentQuestion?.type === 'multiple_choice' && (
                      <RadioGroup
                        value={answers[currentQuestion.id] || ""}
                        onValueChange={(value) => handleAnswerSelect(currentQuestion.id, value)}
                        className="space-y-4"
                      >
                        {(currentQuestion.options as string[]).map((option, index) => (
                          <div key={index} className="flex items-center space-x-2 border p-4 rounded-md">
                            <RadioGroupItem value={option} id={`option-${index}`} />
                            <Label htmlFor={`option-${index}`} className="flex-1 cursor-pointer">
                              {option}
                            </Label>
                          </div>
                        ))}
                      </RadioGroup>
                    )}
                  </CardContent>
                  
                  <Separator />
                  
                  <CardFooter className="flex justify-between py-4">
                    <Button
                      variant="outline"
                      onClick={handlePrevious}
                      disabled={currentQuestionIndex === 0}
                    >
                      Previous
                    </Button>
                    
                    <div>
                      {currentQuestionIndex === questions.length - 1 ? (
                        <Button 
                          onClick={handleSubmit}
                          disabled={submitAttemptMutation.isPending}
                        >
                          {submitAttemptMutation.isPending ? "Submitting..." : "Submit Quiz"}
                        </Button>
                      ) : (
                        <Button onClick={handleNext}>
                          Next
                        </Button>
                      )}
                    </div>
                  </CardFooter>
                </Card>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
