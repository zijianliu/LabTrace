import { SampleStatus, UserRole } from '../types';

const PENDING_RECEIPT: SampleStatus = 'PENDING_RECEIPT';
const PENDING_TEST: SampleStatus = 'PENDING_TEST';
const IN_TEST: SampleStatus = 'IN_TEST';
const PENDING_REVIEW: SampleStatus = 'PENDING_REVIEW';
const REPORTED: SampleStatus = 'REPORTED';
const ARCHIVED: SampleStatus = 'ARCHIVED';
const RETURNED: SampleStatus = 'RETURNED';

const ADMIN: UserRole = 'ADMIN';
const TESTER: UserRole = 'TESTER';
const REVIEWER: UserRole = 'REVIEWER';

export const STATUS_TRANSITIONS: Record<SampleStatus, { to: SampleStatus[]; roles: UserRole[] }[]> = {
  [PENDING_RECEIPT]: [
    { 
      to: [PENDING_TEST], 
      roles: [ADMIN, TESTER] 
    },
    { 
      to: [RETURNED], 
      roles: [ADMIN, TESTER] 
    }
  ],
  [PENDING_TEST]: [
    { 
      to: [IN_TEST], 
      roles: [ADMIN, TESTER] 
    },
    { 
      to: [RETURNED], 
      roles: [ADMIN, TESTER] 
    }
  ],
  [IN_TEST]: [
    { 
      to: [PENDING_REVIEW], 
      roles: [ADMIN, TESTER] 
    }
  ],
  [PENDING_REVIEW]: [
    { 
      to: [IN_TEST], 
      roles: [ADMIN, REVIEWER] 
    },
    { 
      to: [REPORTED], 
      roles: [ADMIN, REVIEWER] 
    }
  ],
  [REPORTED]: [
    { 
      to: [ARCHIVED], 
      roles: [ADMIN, REVIEWER] 
    }
  ],
  [ARCHIVED]: [
    { 
      to: [REPORTED], 
      roles: [ADMIN] 
    }
  ],
  [RETURNED]: []
};

export function canTransition(
  fromStatus: SampleStatus,
  toStatus: SampleStatus,
  userRole: UserRole
): boolean {
  const allowedTransitions = STATUS_TRANSITIONS[fromStatus];
  
  if (!allowedTransitions || allowedTransitions.length === 0) {
    return false;
  }

  for (const transition of allowedTransitions) {
    if (transition.to.includes(toStatus) && transition.roles.includes(userRole)) {
      return true;
    }
  }

  return false;
}

export function getAllowedTransitions(
  currentStatus: SampleStatus,
  userRole: UserRole
): SampleStatus[] {
  const allowedTransitions = STATUS_TRANSITIONS[currentStatus];
  
  if (!allowedTransitions || allowedTransitions.length === 0) {
    return [];
  }

  const allowed: SampleStatus[] = [];
  
  for (const transition of allowedTransitions) {
    if (transition.roles.includes(userRole)) {
      transition.to.forEach(status => {
        if (!allowed.includes(status)) {
          allowed.push(status);
        }
      });
    }
  }

  return allowed;
}

export const STATUS_CAN_ADD_TEST_RECORD: SampleStatus[] = [
  IN_TEST,
  PENDING_REVIEW
];

export const STATUS_CAN_EDIT_TEST_RECORD: SampleStatus[] = [
  IN_TEST
];

export function canAddTestRecord(status: SampleStatus): boolean {
  return STATUS_CAN_ADD_TEST_RECORD.includes(status);
}

export function canEditTestRecord(status: SampleStatus): boolean {
  return STATUS_CAN_EDIT_TEST_RECORD.includes(status);
}
