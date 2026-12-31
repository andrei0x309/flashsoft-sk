import type { Navigation } from '$app/navigation';

type NavigationState = Pick<Navigation, 'type' | 'shallow' | 'willUnload'> | { type: null };

export function isClientNavigationPending(navigation: NavigationState): boolean {
  return navigation.type !== null && !navigation.willUnload && !(navigation.shallow && navigation.type === 'goto');
}
