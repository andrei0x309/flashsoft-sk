<script lang="ts">
import { Swipe } from '#lib/utils/swipe.ts';

interface Props {
  sideMenu?: HTMLElement;
  closeMenu: () => void;
}

let { sideMenu, closeMenu }: Props = $props();

const toggleMenu = () => {
  if (!sideMenu) return;

  sideMenu.classList.add('sideMenuToggle');
  const menuLinks = sideMenu.querySelectorAll<HTMLElement>('.sidebar-menu-nav .sidemenu');

  menuLinks.forEach((menuLink, idx) => {
    setTimeout(
      () => {
        menuLink.style.animation = 'menuLinkSlideLeft 0.8s ease-in forwards';
      },
      130 * (idx + 1)
    );
  });
};

$effect(() => {
  if (!sideMenu) return;

  const swipe = new Swipe(sideMenu, (_event, direction) => {
    if (direction === 'left') {
      closeMenu();
    }
  });

  return () => swipe.destroy();
});
</script>

<button
  aria-label="Open Side Menu"
  id="menu_toggle"
  class="icon-bars menu-phone inline md:hidden"
  onclick={toggleMenu}
></button>