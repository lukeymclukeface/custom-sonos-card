import { describe, expect, it, vi } from 'vitest';
import { handleListAction } from '../../../src/sections/queue/queue-controller-utils';
import type { QueueController } from '../../../src/sections/queue/queue-controller';

function createCtrl(overrides: Record<string, unknown> = {}) {
  const playQueue = vi.fn().mockResolvedValue(undefined);
  const activePlayer = { id: 'media_player.sonos_beam_music_assistant' };
  const ctrl = {
    selectMode: false,
    showOnlyMatches: false,
    shownIndices: [] as number[],
    selectedIndices: new Set<number>(),
    playMenuItemIndex: null as number | null,
    queueItems: [
      { title: 'First', media_content_id: 'library://track/1', queueItemId: 'q0' },
      { title: 'Second', media_content_id: 'library://track/2', queueItemId: 'q1' },
      { title: 'Third', media_content_id: 'library://track/3', queueItemId: 'q2' },
    ],
    selectedQueueIndex: 0,
    activePlayer,
    store: { mediaControlService: { playQueue } },
    requestUpdate: vi.fn(),
    dispatchEvent: vi.fn(),
    ...overrides,
  };
  return { ctrl, playQueue, activePlayer };
}

const asController = (ctrl: object) => ctrl as unknown as QueueController;

describe('clicking a song in the Music Assistant queue', () => {
  it('plays it now, keeping the rest of the queue, without opening the menu', () => {
    const { ctrl, playQueue, activePlayer } = createCtrl();
    handleListAction(asController(ctrl), { type: 'item-click', payload: { displayIndex: 1 } });
    expect(playQueue).toHaveBeenCalledWith(activePlayer, 1, 'q1');
    expect(ctrl.playMenuItemIndex).toBeNull();
  });

  it('plays the song shown, not the one at the same place in the whole queue, while filtered', () => {
    const { ctrl, playQueue, activePlayer } = createCtrl({ showOnlyMatches: true, shownIndices: [2] });
    handleListAction(asController(ctrl), { type: 'item-click', payload: { displayIndex: 0 } });
    expect(playQueue).toHaveBeenCalledWith(activePlayer, 2, 'q2');
  });

  it('toggles the song instead in select mode', () => {
    const { ctrl, playQueue } = createCtrl({ selectMode: true });
    handleListAction(asController(ctrl), { type: 'item-click', payload: { displayIndex: 1 } });
    expect([...ctrl.selectedIndices]).toEqual([1]);
    expect(playQueue).not.toHaveBeenCalled();
  });
});

describe('right-clicking a song in the Music Assistant queue', () => {
  it('opens its menu without playing it', () => {
    const { ctrl, playQueue } = createCtrl();
    handleListAction(asController(ctrl), { type: 'item-menu', payload: { displayIndex: 2 } });
    expect(ctrl.playMenuItemIndex).toBe(2);
    expect(playQueue).not.toHaveBeenCalled();
  });

  it('keeps the menu open when asked twice, as a phone can be', () => {
    const { ctrl } = createCtrl();
    handleListAction(asController(ctrl), { type: 'item-menu', payload: { displayIndex: 2 } });
    handleListAction(asController(ctrl), { type: 'item-menu', payload: { displayIndex: 2 } });
    expect(ctrl.playMenuItemIndex).toBe(2);
  });

  it('does nothing in select mode', () => {
    const { ctrl } = createCtrl({ selectMode: true });
    handleListAction(asController(ctrl), { type: 'item-menu', payload: { displayIndex: 2 } });
    expect(ctrl.playMenuItemIndex).toBeNull();
    expect(ctrl.selectedIndices.size).toBe(0);
  });
});
