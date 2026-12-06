/**
 * SETUP: adds browser features that the test browser (jsdom) does not have.
 * Runs before every frontend test file.
 */

// The app asks "is this a touch screen?" with matchMedia. In tests the answer is always "no".
window.matchMedia = (query: string) =>
  ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }) as MediaQueryList;

// The chat window scrolls to the newest message. In tests scrolling does nothing.
Element.prototype.scrollTo = () => {};
