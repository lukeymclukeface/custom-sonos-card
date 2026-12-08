/**
 * Scrolls the list that holds `element` so the element sits in the middle of
 * it, and moves nothing else. The browser's own scrollIntoView also scrolls
 * every scrollable area above the list, including the dashboard page, so the
 * page jumped each time a new song became the current one.
 */
export function scrollIntoViewWithinList(element: HTMLElement, behavior: ScrollBehavior = 'smooth'): void {
  const list = findScrollableList(element);
  if (!list) {
    return;
  }
  const listTop = list.getBoundingClientRect().top;
  const { top, height } = element.getBoundingClientRect();
  const offset = top - listTop - (list.clientHeight - height) / 2;
  list.scrollTo({ top: list.scrollTop + offset, behavior });
}

/**
 * The nearest area above `element` that scrolls vertically, looking through
 * shadow roots but never past the card itself (its ha-card), so it can't pick
 * the dashboard page.
 */
export function findScrollableList(element: Element): HTMLElement | null {
  for (let node = parentOf(element); node; node = parentOf(node)) {
    if (node.tagName === 'HA-CARD') {
      return null;
    }
    const { overflowY } = getComputedStyle(node);
    if (node instanceof HTMLElement && (overflowY === 'auto' || overflowY === 'scroll')) {
      return node;
    }
  }
  return null;
}

function parentOf(element: Element): Element | null {
  if (element.parentElement) {
    return element.parentElement;
  }
  const root = element.getRootNode();
  return root instanceof ShadowRoot ? root.host : null;
}
