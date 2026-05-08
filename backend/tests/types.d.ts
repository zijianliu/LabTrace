import { User } from '@prisma/client';

declare global {
  var testUsers: {
    admin: User;
    tester1: User;
    tester2: User;
    reviewer1: User;
  };
}

export {};
