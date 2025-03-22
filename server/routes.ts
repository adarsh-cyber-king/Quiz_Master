import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertUserSchema, 
  insertQuizSchema, 
  insertQuestionSchema, 
  insertAttemptSchema 
} from "@shared/schema";
import { z, ZodError } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Users API
  app.get("/api/users", async (req: Request, res: Response) => {
    try {
      const users = await storage.listUsers();
      res.json(users);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.get("/api/users/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const user = await storage.getUser(id);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json(user);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.post("/api/users", async (req: Request, res: Response) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      const user = await storage.createUser(userData);
      res.status(201).json(user);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid user data", errors: (error as z.ZodError).errors });
      }
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  // Quizzes API
  app.get("/api/quizzes", async (req: Request, res: Response) => {
    try {
      const quizzes = await storage.listQuizzes();
      res.json(quizzes);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch quizzes" });
    }
  });

  app.get("/api/quizzes/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const quiz = await storage.getQuiz(id);
      
      if (!quiz) {
        return res.status(404).json({ message: "Quiz not found" });
      }
      
      res.json(quiz);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch quiz" });
    }
  });

  app.post("/api/quizzes", async (req: Request, res: Response) => {
    try {
      const quizData = insertQuizSchema.parse(req.body);
      const quiz = await storage.createQuiz(quizData);
      res.status(201).json(quiz);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid quiz data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create quiz" });
    }
  });

  app.put("/api/quizzes/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const quizData = insertQuizSchema.partial().parse(req.body);
      const quiz = await storage.updateQuiz(id, quizData);
      res.json(quiz);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid quiz data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update quiz" });
    }
  });

  app.delete("/api/quizzes/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteQuiz(id);
      
      if (!success) {
        return res.status(404).json({ message: "Quiz not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete quiz" });
    }
  });

  // Questions API
  app.get("/api/quizzes/:quizId/questions", async (req: Request, res: Response) => {
    try {
      const quizId = parseInt(req.params.quizId);
      const questions = await storage.getQuizQuestions(quizId);
      res.json(questions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch questions" });
    }
  });

  app.post("/api/questions", async (req: Request, res: Response) => {
    try {
      const questionData = insertQuestionSchema.parse(req.body);
      const question = await storage.createQuestion(questionData);
      res.status(201).json(question);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid question data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create question" });
    }
  });

  app.put("/api/questions/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const questionData = insertQuestionSchema.partial().parse(req.body);
      const question = await storage.updateQuestion(id, questionData);
      res.json(question);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid question data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update question" });
    }
  });

  app.delete("/api/questions/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const success = await storage.deleteQuestion(id);
      
      if (!success) {
        return res.status(404).json({ message: "Question not found" });
      }
      
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete question" });
    }
  });

  // Attempts API
  app.post("/api/attempts", async (req: Request, res: Response) => {
    try {
      const attemptData = insertAttemptSchema.parse(req.body);
      const attempt = await storage.createAttempt(attemptData);
      res.status(201).json(attempt);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid attempt data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create attempt" });
    }
  });

  app.get("/api/attempts/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const attempt = await storage.getAttempt(id);
      
      if (!attempt) {
        return res.status(404).json({ message: "Attempt not found" });
      }
      
      res.json(attempt);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch attempt" });
    }
  });

  app.put("/api/attempts/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const attemptData = insertAttemptSchema.partial().parse(req.body);
      const attempt = await storage.updateAttempt(id, attemptData);
      res.json(attempt);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: "Invalid attempt data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update attempt" });
    }
  });

  app.get("/api/users/:userId/attempts", async (req: Request, res: Response) => {
    try {
      const userId = parseInt(req.params.userId);
      const attempts = await storage.getAttemptsByUser(userId);
      res.json(attempts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch attempts" });
    }
  });

  app.get("/api/quizzes/:quizId/attempts", async (req: Request, res: Response) => {
    try {
      const quizId = parseInt(req.params.quizId);
      const attempts = await storage.getAttemptsByQuiz(quizId);
      res.json(attempts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch attempts" });
    }
  });

  // Stats API
  app.get("/api/stats", async (req: Request, res: Response) => {
    try {
      const stats = await storage.getStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  app.get("/api/stats/dashboard", async (req: Request, res: Response) => {
    try {
      const dashboardStats = await storage.getDashboardStats();
      res.json(dashboardStats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  app.get("/api/quizzes/:id/stats", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const quizStats = await storage.getQuizWithStats(id);
      
      if (!quizStats) {
        return res.status(404).json({ message: "Quiz not found" });
      }
      
      res.json(quizStats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch quiz stats" });
    }
  });

  app.get("/api/quizzes/popular/:limit", async (req: Request, res: Response) => {
    try {
      const limit = parseInt(req.params.limit) || 5;
      const popularQuizzes = await storage.getPopularQuizzes(limit);
      res.json(popularQuizzes);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch popular quizzes" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
