/**
 * Test setup file for Vitest
 * This file runs before each test file
 */

import { expect, afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import * as matchers from '@testing-library/jest-dom/matchers';

// Extend Vitest's expect with jest-dom matchers
expect.extend(matchers);

// Cleanup after each test (important for React Testing Library)
afterEach(() => {
  cleanup();
});

