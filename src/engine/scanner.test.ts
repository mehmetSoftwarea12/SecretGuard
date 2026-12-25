import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateShannonEntropy, scanFileContent, shouldSkipPath } from './scanner';

const highEntropyValue = 'A1b2C3d4E5f6G7h8J9k0L1m2N3p4Q5r6';

test('skips documentation, license, and metadata files', () => {
  for (const filePath of [
    'LICENSE',
    'LICENSE.txt',
    'NOTICE',
    'CHANGELOG.md',
    'ThirdPartyNotice.html',
    'metadata.xrm-ms',
    'catalog.cat',
    'package.lock',
  ]) {
    assert.equal(shouldSkipPath(filePath).skip, true, filePath);
    assert.deepEqual(scanFileContent(filePath, filePath, `"${highEntropyValue}"`), {
      findings: [],
      maxEntropy: 0,
    });
  }
});

test('does not report high-entropy HTML and XML metadata attributes', () => {
  assert.ok(calculateShannonEntropy(highEntropyValue) >= 4.2);
  const codeResult = scanFileContent(
    'config.js',
    'config.js',
    `const value = "${highEntropyValue}";`
  );
  assert.ok(codeResult.findings.some((finding) => finding.ruleId === 'high-entropy-token'));

  for (const filePath of ['index.html', 'view.htm', 'manifest.xml']) {
    const source = `<div id="${highEntropyValue}" class="${highEntropyValue}" href="${highEntropyValue}">`;
    assert.equal(scanFileContent(filePath, filePath, source).findings.length, 0, filePath);
  }
});

test('still detects a known API key prefix inside HTML metadata', () => {
  const generatedKey = Array.from({ length: 32 }, (_, index) =>
    String.fromCharCode(65 + (index % 16))
  ).join('');
  const result = scanFileContent(
    'index.html',
    'index.html',
    `<div id="sk-proj-${generatedKey}">`
  );

  assert.ok(result.findings.some((finding) => finding.ruleId === 'openai-api-key'));
});

test('does not flag plain English slugs or ordinary URLs by entropy alone', () => {
  const source =
    '"project-copyright-third-party-license-documentation-assets", "https://cdn.example.test/assets/images/banner";';
  assert.equal(scanFileContent('content.html', 'content.html', source).findings.length, 0);
});
