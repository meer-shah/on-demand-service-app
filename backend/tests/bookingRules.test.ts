import { isValidEdge, isActorPermitted } from '../src/domain/booking-rules';

// Pure unit test of the state machine (no DB).
describe('booking-rules (state machine)', () => {
  test('valid vs invalid edges', () => {
    expect(isValidEdge('PENDING', 'ACCEPTED')).toBe(true);
    expect(isValidEdge('PENDING', 'REJECTED')).toBe(true);
    expect(isValidEdge('PENDING', 'CANCELLED')).toBe(true);
    expect(isValidEdge('ACCEPTED', 'IN_PROGRESS')).toBe(true);
    expect(isValidEdge('IN_PROGRESS', 'COMPLETED')).toBe(true);
    // wrong order / terminal
    expect(isValidEdge('PENDING', 'COMPLETED')).toBe(false);
    expect(isValidEdge('ACCEPTED', 'COMPLETED')).toBe(false);
    expect(isValidEdge('COMPLETED', 'PENDING')).toBe(false);
    expect(isValidEdge('REJECTED', 'CANCELLED')).toBe(false);
    expect(isValidEdge('CANCELLED', 'PENDING')).toBe(false);
  });

  test('who may perform a transition', () => {
    const pending = { customerId: 1, providerId: 2, status: 'PENDING' as const };
    // forward transitions: assigned provider or admin only
    expect(isActorPermitted({ id: 2, role: 'PROVIDER' }, pending, 'ACCEPTED')).toBe(true);
    expect(isActorPermitted({ id: 3, role: 'PROVIDER' }, pending, 'ACCEPTED')).toBe(false);
    expect(isActorPermitted({ id: 1, role: 'CUSTOMER' }, pending, 'ACCEPTED')).toBe(false);
    expect(isActorPermitted({ id: 9, role: 'ADMIN' }, pending, 'ACCEPTED')).toBe(true);
    // cancellation: owner customer (PENDING/ACCEPTED) or admin
    expect(isActorPermitted({ id: 1, role: 'CUSTOMER' }, pending, 'CANCELLED')).toBe(true);
    expect(isActorPermitted({ id: 9, role: 'CUSTOMER' }, pending, 'CANCELLED')).toBe(false);
    expect(isActorPermitted({ id: 9, role: 'ADMIN' }, pending, 'CANCELLED')).toBe(true);
    const inProgress = { ...pending, status: 'IN_PROGRESS' as const };
    expect(isActorPermitted({ id: 1, role: 'CUSTOMER' }, inProgress, 'CANCELLED')).toBe(false);
    expect(isActorPermitted({ id: 9, role: 'ADMIN' }, inProgress, 'CANCELLED')).toBe(true);
  });
});
