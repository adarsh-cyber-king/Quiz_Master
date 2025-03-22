import {
  users, User, InsertUser,
  quizzes, Quiz, InsertQuiz,
  questions, Question, InsertQuestion,
  attempts, Attempt, InsertAttempt,
  stats, Stats, InsertStats,
  AttemptWithDetails, QuizWithStats, DashboardStats
} from "@shared/schema";

export interface IStorage {
  // User Operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  listUsers(): Promise<User[]>;

  // Quiz Operations
  createQuiz(quiz: InsertQuiz): Promise<Quiz>;
  getQuiz(id: number): Promise<Quiz | undefined>;
  listQuizzes(): Promise<Quiz[]>;
  updateQuiz(id: number, quiz: Partial<InsertQuiz>): Promise<Quiz>;
  deleteQuiz(id: number): Promise<boolean>;

  // Question Operations
  createQuestion(question: InsertQuestion): Promise<Question>;
  getQuizQuestions(quizId: number): Promise<Question[]>;
  updateQuestion(id: number, question: Partial<InsertQuestion>): Promise<Question>;
  deleteQuestion(id: number): Promise<boolean>;

  // Attempt Operations
  createAttempt(attempt: InsertAttempt): Promise<Attempt>;
  getAttempt(id: number): Promise<Attempt | undefined>;
  updateAttempt(id: number, attempt: Partial<InsertAttempt>): Promise<Attempt>;
  getAttemptsByUser(userId: number): Promise<Attempt[]>;
  getAttemptsByQuiz(quizId: number): Promise<Attempt[]>;
  getRecentAttempts(limit: number): Promise<AttemptWithDetails[]>;

  // Stats Operations
  getStats(): Promise<Stats>;
  updateStats(stats: Partial<InsertStats>): Promise<Stats>;
  getDashboardStats(): Promise<DashboardStats>;
  getQuizWithStats(quizId: number): Promise<QuizWithStats | undefined>;
  getPopularQuizzes(limit: number): Promise<QuizWithStats[]>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private quizzes: Map<number, Quiz>;
  private questions: Map<number, Question>;
  private attempts: Map<number, Attempt>;
  private statsData: Stats;
  private currentUserId: number;
  private currentQuizId: number;
  private currentQuestionId: number;
  private currentAttemptId: number;

  constructor() {
    this.users = new Map();
    this.quizzes = new Map();
    this.questions = new Map();
    this.attempts = new Map();
    this.currentUserId = 1;
    this.currentQuizId = 1;
    this.currentQuestionId = 1;
    this.currentAttemptId = 1;
    
    this.statsData = {
      id: 1,
      totalQuizzes: 0,
      totalUsers: 0,
      totalAttempts: 0,
      averageScore: 0,
      lastUpdated: new Date()
    };

    // Add some seed data
    this.seedData();
  }

  // User Operations
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    const user: User = { ...insertUser, id, createdAt: new Date() };
    this.users.set(id, user);
    
    // Update stats
    this.statsData.totalUsers = this.users.size;
    this.statsData.lastUpdated = new Date();
    
    return user;
  }

  async listUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  // Quiz Operations
  async createQuiz(insertQuiz: InsertQuiz): Promise<Quiz> {
    const id = this.currentQuizId++;
    const quiz: Quiz = { ...insertQuiz, id, createdAt: new Date() };
    this.quizzes.set(id, quiz);
    
    // Update stats
    this.statsData.totalQuizzes = this.quizzes.size;
    this.statsData.lastUpdated = new Date();
    
    return quiz;
  }

  async getQuiz(id: number): Promise<Quiz | undefined> {
    return this.quizzes.get(id);
  }

  async listQuizzes(): Promise<Quiz[]> {
    return Array.from(this.quizzes.values());
  }

  async updateQuiz(id: number, quiz: Partial<InsertQuiz>): Promise<Quiz> {
    const existingQuiz = this.quizzes.get(id);
    if (!existingQuiz) {
      throw new Error(`Quiz with id ${id} not found`);
    }
    const updatedQuiz = { ...existingQuiz, ...quiz };
    this.quizzes.set(id, updatedQuiz);
    return updatedQuiz;
  }

  async deleteQuiz(id: number): Promise<boolean> {
    return this.quizzes.delete(id);
  }

  // Question Operations
  async createQuestion(insertQuestion: InsertQuestion): Promise<Question> {
    const id = this.currentQuestionId++;
    const question: Question = { ...insertQuestion, id };
    this.questions.set(id, question);
    return question;
  }

  async getQuizQuestions(quizId: number): Promise<Question[]> {
    return Array.from(this.questions.values()).filter(
      (question) => question.quizId === quizId
    );
  }

  async updateQuestion(id: number, question: Partial<InsertQuestion>): Promise<Question> {
    const existingQuestion = this.questions.get(id);
    if (!existingQuestion) {
      throw new Error(`Question with id ${id} not found`);
    }
    const updatedQuestion = { ...existingQuestion, ...question };
    this.questions.set(id, updatedQuestion);
    return updatedQuestion;
  }

  async deleteQuestion(id: number): Promise<boolean> {
    return this.questions.delete(id);
  }

  // Attempt Operations
  async createAttempt(insertAttempt: InsertAttempt): Promise<Attempt> {
    const id = this.currentAttemptId++;
    const attempt: Attempt = { 
      ...insertAttempt, 
      id, 
      startedAt: new Date(),
      completedAt: insertAttempt.status === 'completed' ? new Date() : undefined
    };
    this.attempts.set(id, attempt);
    
    // Update stats
    this.statsData.totalAttempts = this.attempts.size;
    this.calcAverageScore();
    this.statsData.lastUpdated = new Date();
    
    return attempt;
  }

  async getAttempt(id: number): Promise<Attempt | undefined> {
    return this.attempts.get(id);
  }

  async updateAttempt(id: number, attempt: Partial<InsertAttempt>): Promise<Attempt> {
    const existingAttempt = this.attempts.get(id);
    if (!existingAttempt) {
      throw new Error(`Attempt with id ${id} not found`);
    }
    
    const updatedAttempt = { 
      ...existingAttempt, 
      ...attempt,
      completedAt: attempt.status === 'completed' ? new Date() : existingAttempt.completedAt
    };
    
    this.attempts.set(id, updatedAttempt);
    
    // Recalculate average score if status changed to completed
    if (attempt.status === 'completed' && existingAttempt.status !== 'completed') {
      this.calcAverageScore();
      this.statsData.lastUpdated = new Date();
    }
    
    return updatedAttempt;
  }

  async getAttemptsByUser(userId: number): Promise<Attempt[]> {
    return Array.from(this.attempts.values()).filter(
      (attempt) => attempt.userId === userId
    );
  }

  async getAttemptsByQuiz(quizId: number): Promise<Attempt[]> {
    return Array.from(this.attempts.values()).filter(
      (attempt) => attempt.quizId === quizId
    );
  }

  async getRecentAttempts(limit: number): Promise<AttemptWithDetails[]> {
    const allAttempts = Array.from(this.attempts.values())
      .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime())
      .slice(0, limit);
    
    return allAttempts.map(attempt => {
      const quiz = this.quizzes.get(attempt.quizId);
      const user = this.users.get(attempt.userId);
      
      return {
        ...attempt,
        quiz: {
          title: quiz?.title || 'Unknown Quiz'
        },
        user: {
          name: user?.name || 'Unknown User',
          avatarUrl: user?.avatarUrl
        }
      };
    });
  }

  // Stats Operations
  async getStats(): Promise<Stats> {
    return this.statsData;
  }

  async updateStats(stats: Partial<InsertStats>): Promise<Stats> {
    this.statsData = { ...this.statsData, ...stats, lastUpdated: new Date() };
    return this.statsData;
  }

  async getDashboardStats(): Promise<DashboardStats> {
    // Get last 7 days dates
    const dates = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      return date.toISOString().split('T')[0];
    });

    // Quiz activity by date
    const quizByDate = dates.map(date => {
      const dayAttempts = Array.from(this.attempts.values()).filter(
        attempt => attempt.startedAt.toISOString().split('T')[0] === date
      );
      
      const started = dayAttempts.length;
      const completed = dayAttempts.filter(a => a.status === 'completed').length;
      
      return {
        date,
        started,
        completed
      };
    });

    // User distribution
    const userCounts: Record<string, number> = {};
    Array.from(this.users.values()).forEach(user => {
      userCounts[user.role] = (userCounts[user.role] || 0) + 1;
    });
    const userDistribution = Object.entries(userCounts).map(([role, count]) => ({ role, count }));

    // Completion rate
    const completedCount = Array.from(this.attempts.values()).filter(a => a.status === 'completed').length;
    const abandonedCount = this.attempts.size - completedCount;
    const completionRate = [
      { status: 'Completed', count: completedCount },
      { status: 'Abandoned', count: abandonedCount }
    ];

    // Score distribution
    const scoreCounts = {
      '0-20%': 0,
      '21-40%': 0,
      '41-60%': 0,
      '61-80%': 0,
      '81-100%': 0
    };
    
    Array.from(this.attempts.values())
      .filter(a => a.status === 'completed' && a.score !== undefined)
      .forEach(attempt => {
        const score = attempt.score || 0;
        if (score <= 20) scoreCounts['0-20%']++;
        else if (score <= 40) scoreCounts['21-40%']++;
        else if (score <= 60) scoreCounts['41-60%']++;
        else if (score <= 80) scoreCounts['61-80%']++;
        else scoreCounts['81-100%']++;
      });
    
    const scoreDistribution = Object.entries(scoreCounts).map(([range, count]) => ({ range, count }));

    // Top quizzes
    const quizAttemptCounts: Record<number, { count: number, totalScore: number }> = {};
    Array.from(this.attempts.values()).forEach(attempt => {
      if (!quizAttemptCounts[attempt.quizId]) {
        quizAttemptCounts[attempt.quizId] = { count: 0, totalScore: 0 };
      }
      quizAttemptCounts[attempt.quizId].count++;
      if (attempt.score !== undefined) {
        quizAttemptCounts[attempt.quizId].totalScore += attempt.score;
      }
    });
    
    const topQuizzes = Object.entries(quizAttemptCounts)
      .map(([quizId, { count, totalScore }]) => {
        const quiz = this.quizzes.get(Number(quizId));
        if (!quiz) return null;
        
        return {
          id: quiz.id,
          title: quiz.title,
          attemptCount: count,
          averageScore: count > 0 ? Math.round(totalScore / count) : 0,
          status: quiz.status
        };
      })
      .filter(Boolean)
      .sort((a, b) => b!.attemptCount - a!.attemptCount)
      .slice(0, 5) as {
        id: number;
        title: string;
        attemptCount: number;
        averageScore: number;
        status: string;
      }[];

    return {
      totalQuizzes: this.statsData.totalQuizzes,
      totalUsers: this.statsData.totalUsers,
      totalAttempts: this.statsData.totalAttempts,
      averageScore: this.statsData.averageScore,
      quizByDate,
      userDistribution,
      completionRate,
      scoreDistribution,
      topQuizzes,
      recentActivity: await this.getRecentAttempts(5)
    };
  }

  async getQuizWithStats(quizId: number): Promise<QuizWithStats | undefined> {
    const quiz = this.quizzes.get(quizId);
    if (!quiz) return undefined;
    
    const attempts = Array.from(this.attempts.values()).filter(a => a.quizId === quizId);
    const completedAttempts = attempts.filter(a => a.status === 'completed' && a.score !== undefined);
    
    const attemptCount = attempts.length;
    const totalScore = completedAttempts.reduce((sum, a) => sum + (a.score || 0), 0);
    const averageScore = completedAttempts.length > 0 ? Math.round(totalScore / completedAttempts.length) : 0;
    
    return {
      ...quiz,
      attemptCount,
      averageScore,
      status: quiz.status as 'draft' | 'active'
    };
  }

  async getPopularQuizzes(limit: number): Promise<QuizWithStats[]> {
    const quizIds = new Set(Array.from(this.attempts.values()).map(a => a.quizId));
    
    const quizzesWithStats = await Promise.all(
      Array.from(quizIds).map(id => this.getQuizWithStats(id))
    );
    
    return (quizzesWithStats
      .filter(Boolean) as QuizWithStats[])
      .sort((a, b) => b.attemptCount - a.attemptCount)
      .slice(0, limit);
  }

  // Helper methods
  private calcAverageScore() {
    const completedAttempts = Array.from(this.attempts.values())
      .filter(a => a.status === 'completed' && a.score !== undefined);
    
    if (completedAttempts.length === 0) {
      this.statsData.averageScore = 0;
      return;
    }
    
    const totalScore = completedAttempts.reduce((sum, a) => sum + (a.score || 0), 0);
    this.statsData.averageScore = Math.round(totalScore / completedAttempts.length);
  }

  private seedData() {
    // Seed users
    const adminUser: InsertUser = {
      username: "quizmaster_admin",
      password: "SecureAdminPassword123!",
      name: "Quiz Master Admin",
      email: "admin@quizmaster.com",
      role: "administrator",
      avatarUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80"
    };
    this.createUser(adminUser);

    const users: InsertUser[] = [
      {
        username: "sarah",
        password: "password",
        name: "Sarah Chen",
        email: "sarah@example.com",
        role: "student",
        avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80"
      },
      {
        username: "michael",
        password: "password",
        name: "Michael Foster",
        email: "michael@example.com",
        role: "student",
        avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80"
      },
      {
        username: "robert",
        password: "password",
        name: "Robert Wilson",
        email: "robert@example.com",
        role: "student",
        avatarUrl: "https://images.unsplash.com/photo-1599566150163-29194dcaad36?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80"
      },
      {
        username: "linda",
        password: "password",
        name: "Linda Cooper",
        email: "linda@example.com",
        role: "teacher",
        avatarUrl: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80"
      },
      {
        username: "tom",
        password: "password",
        name: "Tom Johnson",
        email: "tom@example.com",
        role: "student",
        avatarUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80"
      }
    ];

    users.forEach(user => this.createUser(user));
    
    // Seed quizzes
    const quizzes: InsertQuiz[] = [
      {
        title: "JavaScript Fundamentals",
        description: "Test your knowledge of JavaScript basics",
        createdBy: 1,
        status: "active",
        timeLimit: 30,
        passingScore: 70
      },
      {
        title: "CSS Flexbox & Grid",
        description: "Learn about modern CSS layout techniques",
        createdBy: 1,
        status: "active",
        timeLimit: 25,
        passingScore: 60
      },
      {
        title: "React Fundamentals",
        description: "Test your React knowledge",
        createdBy: 4,
        status: "active",
        timeLimit: 40,
        passingScore: 75
      },
      {
        title: "Node.js Basics",
        description: "Introduction to Node.js",
        createdBy: 4,
        status: "active",
        timeLimit: 35,
        passingScore: 65
      },
      {
        title: "Git & GitHub",
        description: "Version control basics",
        createdBy: 1,
        status: "draft",
        timeLimit: 20,
        passingScore: 60
      }
    ];
    
    const createdQuizzes = quizzes.map(quiz => this.createQuiz(quiz));
    
    // Seed questions
    const jsQuestions: InsertQuestion[] = [
      {
        quizId: 1,
        text: "What is JavaScript?",
        type: "multiple_choice",
        options: ["A programming language", "A markup language", "A styling language", "A database language"],
        correctAnswer: "A programming language",
        points: 1
      },
      {
        quizId: 1,
        text: "Which keyword is used to define a variable in JavaScript?",
        type: "multiple_choice",
        options: ["var", "let", "const", "All of the above"],
        correctAnswer: "All of the above",
        points: 1
      },
      {
        quizId: 1,
        text: "Which method is used to add an element at the end of an array?",
        type: "multiple_choice",
        options: ["push()", "pop()", "shift()", "unshift()"],
        correctAnswer: "push()",
        points: 1
      }
    ];
    
    const cssQuestions: InsertQuestion[] = [
      {
        quizId: 2,
        text: "What does CSS stand for?",
        type: "multiple_choice",
        options: ["Cascading Style Sheets", "Creative Style System", "Computer Style Sheets", "Colorful Style Sheets"],
        correctAnswer: "Cascading Style Sheets",
        points: 1
      },
      {
        quizId: 2,
        text: "Which property is used to change the background color?",
        type: "multiple_choice",
        options: ["color", "background-color", "bgcolor", "background"],
        correctAnswer: "background-color",
        points: 1
      }
    ];
    
    jsQuestions.forEach(q => this.createQuestion(q));
    cssQuestions.forEach(q => this.createQuestion(q));
    
    // Seed attempts
    const attempts: InsertAttempt[] = [
      {
        quizId: 1,
        userId: 2,
        completedAt: new Date(Date.now() - 3 * 60 * 60 * 1000), // 3 hours ago
        score: 92,
        answers: [
          { questionId: 1, answer: "A programming language" },
          { questionId: 2, answer: "All of the above" },
          { questionId: 3, answer: "push()" }
        ],
        status: "completed"
      },
      {
        quizId: 2,
        userId: 3,
        completedAt: new Date(Date.now() - 5 * 60 * 60 * 1000), // 5 hours ago
        score: 78,
        answers: [
          { questionId: 4, answer: "Cascading Style Sheets" },
          { questionId: 5, answer: "background" }
        ],
        status: "completed"
      },
      {
        quizId: 3,
        userId: 4,
        completedAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
        score: 65,
        answers: [],
        status: "completed"
      },
      {
        quizId: 4,
        userId: 5,
        answers: [],
        status: "in_progress"
      },
      {
        quizId: 5,
        userId: 6,
        completedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        score: 88,
        answers: [],
        status: "completed"
      }
    ];
    
    attempts.forEach(a => this.createAttempt(a));
    
    // Create more attempts for stats
    const additionalAttempts: Partial<InsertAttempt>[] = [];
    
    // Generate random attempts for quizzes to populate stats
    for (let i = 0; i < 30; i++) {
      const quizId = Math.floor(Math.random() * 5) + 1;
      const userId = Math.floor(Math.random() * 5) + 2;
      const score = Math.floor(Math.random() * 100) + 1;
      const daysAgo = Math.floor(Math.random() * 7);
      
      additionalAttempts.push({
        quizId,
        userId,
        completedAt: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000),
        score,
        answers: [],
        status: "completed"
      });
    }
    
    additionalAttempts.forEach(a => this.createAttempt(a as InsertAttempt));
  }
}

export const storage = new MemStorage();
