import { PrismaClient, User } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { AppError } from '../middleware/errorHandler';
import { generateToken } from '../middleware/auth';
import { JWTPayload, UserRole } from '../types';

const prisma = new PrismaClient();

const ADMIN: UserRole = 'ADMIN';
const TESTER: UserRole = 'TESTER';
const REVIEWER: UserRole = 'REVIEWER';

const MOCK_USERS: { username: string; password: string; role: UserRole; name: string }[] = [
  { username: 'admin', password: 'admin123', role: ADMIN, name: '系统管理员' },
  { username: 'tester1', password: 'tester123', role: TESTER, name: '检测员张三' },
  { username: 'tester2', password: 'tester123', role: TESTER, name: '检测员李四' },
  { username: 'reviewer1', password: 'reviewer123', role: REVIEWER, name: '复核员王五' }
];

export const authService = {
  async initializeMockUsers(): Promise<void> {
    for (const mockUser of MOCK_USERS) {
      const existingUser = await prisma.user.findUnique({
        where: { username: mockUser.username }
      });

      if (!existingUser) {
        const hashedPassword = await bcrypt.hash(mockUser.password, 10);
        await prisma.user.create({
          data: {
            username: mockUser.username,
            password: hashedPassword,
            role: mockUser.role,
            name: mockUser.name
          }
        });
      }
    }
  },

  async login(username: string, password: string): Promise<{ user: User; token: string }> {
    const user = await prisma.user.findUnique({
      where: { username }
    });

    if (!user) {
      throw new AppError('用户名或密码错误', 401);
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    
    if (!isPasswordValid) {
      throw new AppError('用户名或密码错误', 401);
    }

    const payload: JWTPayload = {
      userId: user.id,
      username: user.username,
      role: user.role as UserRole
    };

    const token = generateToken(payload);

    return { user, token };
  },

  async findById(id: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        role: true,
        name: true,
        createdAt: true,
        updatedAt: true
      }
    });
  },

  async findAll(): Promise<User[]> {
    return prisma.user.findMany({
      select: {
        id: true,
        username: true,
        role: true,
        name: true,
        createdAt: true,
        updatedAt: true
      },
      orderBy: { createdAt: 'desc' }
    });
  },

  async getCurrentUser(userId: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        role: true,
        name: true,
        createdAt: true,
        updatedAt: true
      }
    });
  }
};
