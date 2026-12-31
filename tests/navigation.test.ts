import { describe, expect, test } from 'bun:test';
import { isClientNavigationPending } from '../src/lib/utils/navigation.ts';

describe('navigation loading state', () => {
  test('shows loading only during an active client-side navigation', () => {
    expect(isClientNavigationPending({ type: 'link', shallow: false, willUnload: false })).toBe(true);
    expect(isClientNavigationPending({ type: 'popstate', shallow: false, willUnload: false })).toBe(true);
    expect(isClientNavigationPending({ type: null })).toBe(false);
    expect(isClientNavigationPending({ type: 'link', shallow: false, willUnload: true })).toBe(false);
    expect(isClientNavigationPending({ type: 'leave', shallow: false, willUnload: true })).toBe(false);
    expect(isClientNavigationPending({ type: 'goto', shallow: true, willUnload: false })).toBe(false);
  });
});
