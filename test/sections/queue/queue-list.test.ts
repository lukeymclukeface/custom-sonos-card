import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../../../src/sections/queue/queue-list';
import type { QueueList } from '../../../src/sections/queue/queue-list';
import type { QueueListAction } from '../../../src/sections/queue/queue.types';

const store = { config: {}, activePlayer: { isPlaying: () => false } };
const items = [{ title: 'First' }, { title: 'Second' }, { title: 'Third' }];

async function renderList(props: Partial<QueueList> = {}) {
  const list = document.createElement('sonos-queue-list') as QueueList;
  Object.assign(list, { store, displayItems: items, hasItemMenu: true, ...props });
  const actions: QueueListAction[] = [];
  list.addEventListener('queue-list-action', (e) => actions.push((e as CustomEvent<QueueListAction>).detail));
  document.body.appendChild(list);
  await list.updateComplete;
  const rows = [...list.shadowRoot!.querySelectorAll<HTMLElement>('sonos-media-row')];
  return { list, rows, actions };
}

function pointer(type: string, pointerType: string, clientX = 0, clientY = 0) {
  return Object.assign(new MouseEvent(type, { bubbles: true, composed: true, clientX, clientY }), { pointerType });
}

function rightClick() {
  return new MouseEvent('contextmenu', { bubbles: true, composed: true, cancelable: true });
}

describe('queue list rows', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('show album art as tall as the row', async () => {
    const { rows } = await renderList();
    await Promise.all(rows.map((row) => (row as HTMLElement & { updateComplete: Promise<void> }).updateComplete));
    for (const row of rows) {
      expect(row.shadowRoot!.querySelector('mwc-list-item')!.classList.contains('large-thumbnail')).toBe(true);
    }
  });
});

describe('queue list clicks', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('reports a plain click as a click', async () => {
    const { rows, actions } = await renderList();
    rows[1].click();
    expect(actions).toEqual([{ type: 'item-click', payload: { displayIndex: 1 } }]);
  });

  it('opens the menu on right-click instead of the browser menu', async () => {
    const { rows, actions } = await renderList();
    const event = rightClick();
    rows[2].dispatchEvent(event);
    expect(actions).toEqual([{ type: 'item-menu', payload: { displayIndex: 2 } }]);
    expect(event.defaultPrevented).toBe(true);
  });

  it('takes focus off a song after a click or right-click, so no grey shading stays behind', async () => {
    const { rows } = await renderList();
    await Promise.all(rows.map((row) => (row as HTMLElement & { updateComplete: Promise<void> }).updateComplete));
    for (const send of [(row: HTMLElement) => row.click(), (row: HTMLElement) => row.dispatchEvent(rightClick())]) {
      const item = rows[1].shadowRoot!.querySelector<HTMLElement>('mwc-list-item')!;
      item.tabIndex = 0;
      item.focus();
      expect(rows[1].shadowRoot!.activeElement).toBe(item);
      send(rows[1]);
      expect(rows[1].shadowRoot!.activeElement).toBeNull();
    }
  });

  it('leaves right-click alone where the queue has no menu, or in select mode', async () => {
    for (const props of [{ hasItemMenu: false }, { selectMode: true }]) {
      const { rows, actions } = await renderList(props);
      const event = rightClick();
      rows[0].dispatchEvent(event);
      expect(actions).toEqual([]);
      expect(event.defaultPrevented).toBe(false);
      document.body.innerHTML = '';
    }
  });
});

describe('queue list press and hold', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('opens the menu after half a second, and swallows the click that follows', async () => {
    const { rows, actions } = await renderList();
    rows[1].dispatchEvent(pointer('pointerdown', 'touch'));
    vi.advanceTimersByTime(499);
    expect(actions).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(actions).toEqual([{ type: 'item-menu', payload: { displayIndex: 1 } }]);

    rows[1].dispatchEvent(pointer('pointerup', 'touch'));
    rows[1].click();
    expect(actions).toHaveLength(1);

    // The next tap is a normal click again.
    rows[0].dispatchEvent(pointer('pointerdown', 'touch'));
    rows[0].dispatchEvent(pointer('pointerup', 'touch'));
    rows[0].click();
    expect(actions[1]).toEqual({ type: 'item-click', payload: { displayIndex: 0 } });
  });

  it('treats a quick tap as a click', async () => {
    const { rows, actions } = await renderList();
    rows[1].dispatchEvent(pointer('pointerdown', 'touch'));
    vi.advanceTimersByTime(200);
    rows[1].dispatchEvent(pointer('pointerup', 'touch'));
    rows[1].click();
    vi.advanceTimersByTime(1000);
    expect(actions).toEqual([{ type: 'item-click', payload: { displayIndex: 1 } }]);
  });

  it('cancels when the finger moves, as when scrolling the list', async () => {
    const { rows, actions } = await renderList();
    rows[1].dispatchEvent(pointer('pointerdown', 'touch', 50, 50));
    rows[1].dispatchEvent(pointer('pointermove', 'touch', 50, 70));
    vi.advanceTimersByTime(1000);
    expect(actions).toEqual([]);
  });

  it('ignores holding the mouse button, which has right-click instead', async () => {
    const { rows, actions } = await renderList();
    rows[1].dispatchEvent(pointer('pointerdown', 'mouse'));
    vi.advanceTimersByTime(1000);
    expect(actions).toEqual([]);
  });
});
