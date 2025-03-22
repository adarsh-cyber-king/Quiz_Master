import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  role: text("role").notNull().default("student"),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const quizzes = pgTable("quizzes", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  createdBy: integer("created_by").notNull(),
  status: text("status").notNull().default("draft"),
  timeLimit: integer("time_limit"),
  passingScore: integer("passing_score"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const questions = pgTable("questions", {
  id: serial("id").primaryKey(),
  quizId: integer("quiz_id").notNull(),
  text: text("text").notNull(),
  type: text("type").notNull().default("multiple_choice"),
  options: jsonb("options"),
  correctAnswer: jsonb("correct_answer").notNull(),
  points: integer("points").notNull().default(1),
});

export const attempts = pgTable("attempts", {
  id: serial("id").primaryKey(),
  quizId: integer("quiz_id").notNull(),
  userId: integer("user_id").notNull(),
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  score: integer("score"),
  answers: jsonb("answers"),
  status: text("status").notNull().default("in_progress"),
});

export const stats = pgTable("stats", {
  id: serial("id").primaryKey(),
  totalQuizzes: integer("total_quizzes").notNull().default(0),
  totalUsers: integer("total_users").notNull().default(0),
  totalAttempts: integer("total_attempts").notNull().default(0),
  averageScore: integer("average_score").notNull().default(0),
  lastUpdated: timestamp("last_updated").defaultNow(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertQuizSchema = createInsertSchema(quizzes).omit({
  id: true,
  createdAt: true,
});

export const insertQuestionSchema = createInsertSchema(questions).omit({
  id: true,
});

export const insertAttemptSchema = createInsertSchema(attempts).omit({
  id: true,
  startedAt: true,
});

export const insertStatsSchema = createInsertSchema(stats).omit({
  id: true,
  lastUpdated: true,
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertQuiz = z.infer<typeof insertQuizSchema>;
export type Quiz = typeof quizzes.$inferSelect;

export type InsertQuestion = z.infer<typeof insertQuestionSchema>;
export type Question = typeof questions.$inferSelect;

export type InsertAttempt = z.infer<typeof insertAttemptSchema>;
export type Attempt = typeof attempts.$inferSelect;

export type InsertStats = z.infer<typeof insertStatsSchema>;
export type Stats = typeof stats.$inferSelect;

// Custom types for frontend
export type QuizWithStats = Quiz & {
  attemptCount: number;
  averageScore: number;
  status: 'draft' | 'active';
};

export type AttemptWithDetails = Attempt & {
  quiz: {
    title: string;
  };
  user: {
    name: string;
    avatarUrl?: string;
  };
};

export type DashboardStats = {
  totalQuizzes: number;
  totalUsers: number;
  totalAttempts: number;
  averageScore: number;
  quizByDate: {
    date: string;
    started: number;
    completed: number;
  }[];
  userDistribution: {
    role: string;
    count: number;
  }[];
  completionRate: {
    status: string;
    count: number;
  }[];
  scoreDistribution: {
    range: string;
    count: number;
  }[];
  topQuizzes: {
    id: number;
    title: string;
    attemptCount: number;
    averageScore: number;
    status: string;
  }[];
  recentActivity: AttemptWithDetails[];
};
