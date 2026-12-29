export type SwipeDirection = 'up' | 'down' | 'left' | 'right' | 'undetermined';

export class Swipe {
  private elem: HTMLElement;
  private callback: (event: TouchEvent, direction: SwipeDirection) => void;
  private handleEvent: (e: TouchEvent) => void;
  private touches = {
    touchstart: { x: -1, y: -1 },
    touchmove: { x: -1, y: -1 },
    direction: 'undetermined' as SwipeDirection
  };

  constructor(elem: HTMLElement, callback: (event: TouchEvent, direction: SwipeDirection) => void) {
    this.elem = elem;
    this.callback = callback;
    this.handleEvent = (e: TouchEvent) => this.touchHandler(e);

    this.elem.addEventListener('touchstart', this.handleEvent, { passive: true });
    this.elem.addEventListener('touchmove', this.handleEvent, { passive: true });
    this.elem.addEventListener('touchend', this.handleEvent, { passive: true });
  }

  private touchHandler(event: TouchEvent) {
    if (!event?.touches) return;

    const touch = event.touches[0];
    if (touch && (event.type === 'touchstart' || event.type === 'touchmove')) {
      this.touches[event.type].x = touch.pageX;
      this.touches[event.type].y = touch.pageY;
    } else if (event.type === 'touchend') {
      const dx = Math.abs(this.touches.touchstart.x - this.touches.touchmove.x);
      const dy = Math.abs(this.touches.touchstart.y - this.touches.touchmove.y);

      if (dx > dy) {
        this.touches.direction = this.touches.touchstart.x < this.touches.touchmove.x ? 'right' : 'left';
      } else {
        this.touches.direction = this.touches.touchstart.y < this.touches.touchmove.y ? 'down' : 'up';
      }

      this.callback(event, this.touches.direction);
    }
  }

  destroy() {
    this.elem.removeEventListener('touchstart', this.handleEvent);
    this.elem.removeEventListener('touchmove', this.handleEvent);
    this.elem.removeEventListener('touchend', this.handleEvent);
  }
}
