// Turns the Playwright report into the small file the site shows.
import { readFileSync, writeFileSync } from 'node:fs';

const { stats } = JSON.parse(readFileSync('test-results/results.json', 'utf8'));
const { GITHUB_SERVER_URL, GITHUB_REPOSITORY, GITHUB_RUN_ID } = process.env;
writeFileSync('site/results.json', JSON.stringify({
  date: stats.startTime,
  passed: stats.expected + stats.flaky,
  url: GITHUB_RUN_ID && `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`,
}) + '\n');
