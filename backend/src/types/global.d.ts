import { User } from '@prisma/client';

declare global {
  namespace NodeJS {
    interface Global {
      testUsers: {
        admin: User;
        tester1: User;
        tester2: User;
        reviewer1: User;
      };
    }
  }
}

export {};
