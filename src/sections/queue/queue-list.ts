import { css, html, LitElement } from 'lit';
import { property } from 'lit/decorators.js';
import type Store from '../../model/store';
import type { MediaPlayerItem } from '../../types';
import { customEvent } from '../../utils/utils';
import { scrollIntoViewWithinList } from '../../utils/scroll-utils';
import type { QueueListAction } from './queue.types';
import '../../components/media-row';

/** How long a finger has to rest on a song to open its menu, like a right-click. */
const LONG_PRESS_MS = 500;
/** How far a finger can drift during a press before it counts as scrolling. */
const LONG_PRESS_SLOP_PX = 10;

export class QueueList extends LitElement {
  @property({ type: Boolean }) loading = false;
  @property({ type: Boolean }) searchExpanded = false;
  @property({ type: Number }) selectedIndex = -1;
  @property({ type: Number }) searchHighlightIndex = -1;
  @property({ type: Boolean }) selectMode = false;
  @property({ type: Boolean }) showQueueButton = false;
  /** Right-clicking a song, or pressing and holding it, opens its menu. */
  @property({ type: Boolean }) hasItemMenu = false;
  @property({ attribute: false }) store!: Store;
  @property({ attribute: false }) displayItems: MediaPlayerItem[] = [];
  @property({ attribute: false }) shownIndices: number[] = [];
  @property({ attribute: false }) selectedIndices = new Set<number>();
  private longPressTimer: ReturnType<typeof setTimeout> | null = null;
  private longPressStart: { x: number; y: number } | null = null;

  scrollToItem(index: number) {
    const row = this.shadowRoot?.querySelectorAll<HTMLElement>('sonos-media-row')?.[index];
    if (row) {
      scrollIntoViewWithinList(row);
    }
  }

  render() {
    return html`
      <div class="list ${this.searchExpanded ? 'search-active' : ''}">
        <div class="loading" ?hidden=${!this.loading}><ha-spinner></ha-spinner></div>
        <mwc-list multi ?hidden=${this.loading}>
          ${this.displayItems.map((item, index) => {
            const realIndex = this.shownIndices.length > 0 ? this.shownIndices[index] : index;
            const isSelected = this.selectedIndex >= 0 && realIndex === this.selectedIndex;
            const isPlaying = isSelected && this.store.activePlayer.isPlaying();
            const isSearchHighlight = this.searchHighlightIndex === realIndex;
            const isChecked = this.selectedIndices.has(realIndex);
            const queueButtonDisabled = isSelected || (this.selectedIndex >= 0 && realIndex === this.selectedIndex + 1);
            return html`
              <sonos-media-row
                @click=${(e: Event) => this.onClick(e, index)}
                @contextmenu=${(e: MouseEvent) => this.onContextMenu(e, index)}
                @pointerdown=${(e: PointerEvent) => this.onPointerDown(e, index)}
                @pointermove=${this.onPointerMove}
                @pointerup=${this.cancelLongPress}
                @pointercancel=${this.cancelLongPress}
                @pointerleave=${this.cancelLongPress}
                .item=${item}
                .largeThumbnail=${true}
                .selected=${isSelected}
                .playing=${isPlaying}
                .searchHighlight=${isSearchHighlight}
                .showCheckbox=${this.selectMode}
                .showQueueButton=${this.showQueueButton}
                .queueButtonDisabled=${queueButtonDisabled}
                .checked=${isChecked}
                @checkbox-change=${(e: CustomEvent<{ checked: boolean }>) =>
                  this.dispatchAction({ type: 'checkbox-change', payload: { realIndex, checked: e.detail.checked } })}
                @queue-item=${() => this.dispatchAction({ type: 'queue-item', payload: { realIndex } })}
                .store=${this.store}
              ></sonos-media-row>
            `;
          })}
        </mwc-list>
      </div>
    `;
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.cancelLongPress();
  }

  private get menuEnabled() {
    return this.hasItemMenu && !this.selectMode;
  }

  private onClick(e: Event, index: number) {
    releaseFocus(e.currentTarget as Element);
    this.dispatchAction({ type: 'item-click', payload: { displayIndex: index } });
  }

  private onContextMenu(e: MouseEvent, index: number) {
    releaseFocus(e.currentTarget as Element);
    if (!this.menuEnabled) {
      return;
    }
    e.preventDefault();
    this.dispatchAction({ type: 'item-menu', payload: { displayIndex: index } });
  }

  // Phones and tablets have no right-click, and iPhones never send a
  // contextmenu event, so pressing and holding a song opens the menu too.
  private onPointerDown(e: PointerEvent, index: number) {
    this.cancelLongPress();
    if (e.pointerType !== 'touch' || !this.menuEnabled) {
      return;
    }
    const row = e.currentTarget as Element;
    this.longPressStart = { x: e.clientX, y: e.clientY };
    this.longPressTimer = setTimeout(() => {
      this.longPressTimer = null;
      this.longPressStart = null;
      releaseFocus(row);
      swallowNextClick();
      this.dispatchAction({ type: 'item-menu', payload: { displayIndex: index } });
    }, LONG_PRESS_MS);
  }

  private onPointerMove = (e: PointerEvent) => {
    const start = this.longPressStart;
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > LONG_PRESS_SLOP_PX) {
      this.cancelLongPress();
    }
  };

  private cancelLongPress = () => {
    if (this.longPressTimer) {
      clearTimeout(this.longPressTimer);
    }
    this.longPressTimer = null;
    this.longPressStart = null;
  };

  private dispatchAction(action: QueueListAction) {
    this.dispatchEvent(customEvent('queue-list-action', action));
  }

  // The album art lines up with the header's title, and the list stops the
  // same distance above the card's bottom edge. The title sits 1rem in (the
  // header's and title's 0.5rem paddings) and a row's large art 0.3rem (the
  // row's margin). The card makes its content as tall as the whole card but
  // starts it inside the card's top border, so the bottom also makes up both
  // borders.
  static styles = css`
    :host {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
      overflow: hidden;
      padding: 0 0.7rem calc(1rem + 2 * var(--ha-card-border-width, 1px));
    }
    [hidden] {
      display: none !important;
    }
    .list {
      overflow-y: auto;
      overflow-x: hidden;
      position: relative;
      flex: 1;
      --mdc-icon-button-size: 1.5em;
      --mdc-icon-size: 1em;
    }
    .list.search-active {
      padding-top: 3rem;
    }
    /* Holding a song shouldn't select its text or open the phone's own menu. */
    sonos-media-row {
      -webkit-touch-callout: none;
      -webkit-user-select: none;
      user-select: none;
    }
    .loading {
      display: flex;
      justify-content: center;
      padding: 2rem;
    }
  `;
}

/**
 * Takes focus off a song once it's been clicked. A focused row is shaded grey,
 * and the list reuses its rows when the queue changes order, so the shading
 * stayed behind on whichever song moved into the clicked row's place.
 */
function releaseFocus(row: Element | null) {
  const focused = row?.shadowRoot?.activeElement;
  if (focused instanceof HTMLElement) {
    focused.blur();
  }
}

/**
 * Stops the click that can follow a press-and-hold, so it neither plays the
 * song nor lands on the menu's backdrop and closes the menu straight away. The
 * next press clears it, in case no click came.
 */
function swallowNextClick() {
  const swallow = (e: Event) => {
    e.stopPropagation();
    e.preventDefault();
    stop();
  };
  const stop = () => {
    window.removeEventListener('click', swallow, true);
    window.removeEventListener('pointerdown', stop, true);
  };
  window.addEventListener('click', swallow, true);
  window.addEventListener('pointerdown', stop, true);
}

customElements.define('sonos-queue-list', QueueList);
