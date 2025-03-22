import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/Dashboard";
import Quizzes from "@/pages/Quizzes";
import CreateQuiz from "@/pages/CreateQuiz";
import TakeQuiz from "@/pages/TakeQuiz";
import Reports from "@/pages/Reports";
import Users from "@/pages/Users";
import Performance from "@/pages/Performance";
import Settings from "@/pages/Settings";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/quizzes" component={Quizzes} />
      <Route path="/quizzes/create" component={CreateQuiz} />
      <Route path="/quizzes/:id" component={TakeQuiz} />
      <Route path="/reports" component={Reports} />
      <Route path="/users" component={Users} />
      <Route path="/performance" component={Performance} />
      <Route path="/settings" component={Settings} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router />
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;
