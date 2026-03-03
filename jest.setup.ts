import "@testing-library/jest-dom";

// scrollIntoView is not implemented in jsdom
Element.prototype.scrollIntoView = jest.fn();