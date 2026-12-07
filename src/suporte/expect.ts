import { expect as base } from '@playwright/test';

/** Asserções web-first (repetem até passar). 10 s: o empréstimo passa por um Web Service interno do ParaBank. */
export const expect = base.configure({ timeout: 10_000 });
