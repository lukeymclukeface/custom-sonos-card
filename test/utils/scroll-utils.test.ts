import { afterEach, describe, expect, it, vi } from 'vitest';
import { findScrollableList, scrollIntoViewWithinList } from '../../src/utils/scroll-utils';

function rect(top: number, height: number): DOMRect {
  return { top, height, bottom: top + height, left: 0, right: 100, width: 100, x: 0, y: top, toJSON: () => ({}) } as DOMRect;
}

/** A page that scrolls, holding a card whose list scrolls, with a row inside a shadow root. */
function buildPage() {
  const page = document.createElement('div');
  page.style.overflowY = 'auto';
  const card = document.createElement('ha-card');
  const list = document.createElement('div');
  list.style.overflowY = 'auto';
  const host = document.createElement('div');
  const row = document.createElement('div');
  host.attachShadow({ mode: 'open' }).appendChild(row);
  list.appendChild(host);
  card.appendChild(list);
  page.appendChild(card);
  document.body.appendChild(page);
  return { page, card, list, row };
}

describe('scrolling a row into view', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('finds the list through shadow roots', () => {
    const { list, row } = buildPage();
    expect(findScrollableList(row)).toBe(list);
  });

  it('never looks past the card, so it cannot pick the page', () => {
    const { list, row } = buildPage();
    list.style.overflowY = 'visible';
    expect(findScrollableList(row)).toBeNull();
  });

  it('centres the row by scrolling only the list', () => {
    const { page, list, row } = buildPage();
    list.getBoundingClientRect = () => rect(100, 200);
    Object.defineProperty(list, 'clientHeight', { value: 200 });
    list.scrollTop = 50;
    row.getBoundingClientRect = () => rect(400, 30);
    list.scrollTo = vi.fn() as typeof list.scrollTo;
    page.scrollTo = vi.fn() as typeof page.scrollTo;
    row.scrollIntoView = vi.fn();

    scrollIntoViewWithinList(row);

    // The row is 300px below the list's top; centring it in 200px takes 85px off.
    expect(list.scrollTo).toHaveBeenCalledWith({ top: 50 + 300 - 85, behavior: 'smooth' });
    expect(page.scrollTo).not.toHaveBeenCalled();
    expect(row.scrollIntoView).not.toHaveBeenCalled();
  });

  it('does nothing when the card has no scrolling list', () => {
    const { page, list, row } = buildPage();
    list.style.overflowY = 'visible';
    page.scrollTo = vi.fn() as typeof page.scrollTo;
    scrollIntoViewWithinList(row);
    expect(page.scrollTo).not.toHaveBeenCalled();
  });
});
