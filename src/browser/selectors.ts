/**
 * UI Selectors for Anthropic Workbench.
 *
 * These selectors target the Workbench evaluation UI.
 * Update as needed if the UI changes.
 */

/**
 * Note: Puppeteer doesn't support :has-text() like Playwright.
 * Use data-testid selectors as primary, with CSS fallbacks.
 * For text-based matching, use XPath or page.evaluate().
 */
export const SELECTORS = {
  // Main navigation
  workbench: '[data-testid="workbench"]',
  evaluateTab: 'button[aria-label="Evaluate"], [data-testid="evaluate-tab"], [role="tab"]',

  // Prompt editor
  promptEditor: '[data-testid="prompt-editor"]',
  systemPromptInput: '[data-testid="system-prompt-input"], textarea[placeholder*="system"], div.overflow-x-visible > div.relative [data-testid="editor"] > div[contenteditable="true"]',
  userMessageInput: '[data-testid="user-message-input"], textarea[placeholder*="user"], [data-testid="user-message-0"] [data-testid="editor"] > div[contenteditable="true"], div.overflow-x-visible > div.border-0\\.5 [data-testid="editor"] > div[contenteditable="true"]',
  modelSelector: '[data-testid="model-selector"], [aria-label*="model"]',

  // Generate Prompt feature
  generatePromptButton: '[data-testid="generate-prompt-button"]',
  generatePromptModal: '[data-testid="generate-prompt-modal"], [role="dialog"]',
  generatePromptInput: '[data-testid="generate-prompt-input"], [role="dialog"] textarea',
  generatePromptSubmit: '[data-testid="generate-prompt-submit"]',

  // Prompt management
  newPromptButton: '[data-testid="new-prompt-button"]',
  promptsListButton: '[data-testid="prompts-list-button"]',
  renamePromptButton: '[data-testid="rename-prompt-item"]',
  promptNameInput: '[data-testid="prompt-name-input"], input[type="text"]',
  savePromptButton: '[data-testid="save-prompt"]',
  promptVersionSelector: '[data-testid="version-selector"]',

  // Versioning
  createVersionButton: '[data-testid="create-version-button"]',
  versionDropdown: '[data-testid="version-dropdown"], [aria-label*="version"]',
  versionMenuItem: (version: number) => `[data-testid="version-${version}"], [data-version="${version}"]`,
  currentVersionLabel: '[data-testid="current-version"], .version-label',

  // Test cases / Evaluation
  evaluateSection: '[data-testid="evaluate-section"]',
  addRowButton: '[data-testid="add-row-button"]',
  generateTestCaseButton: '[data-testid="generate-test-case"]',
  testCaseRow: '[data-testid="test-case-row"], tr[data-row-id], table tbody tr',
  variableInput: '[data-testid="variable-input"], input[data-variable]',

  // Variable cells (by variable name pattern)
  variableCell: (varName: string) => `[data-variable="${varName}"]`,

  // Run evaluation
  runButton: '[data-testid="run-button"]',
  runAllButton: '[data-testid="run-all-button"]',

  // Results
  outputCell: '[data-testid="output-cell"], td.output',
  scoreCell: '[data-testid="score-cell"], td.score',
  gradeSelector: '[data-testid="grade-selector"], select[aria-label*="grade"]',
  gradeOption: (score: number) => `option[value="${score}"]`,

  // Export/Import - Export to CSV button has no data-testid, use XPath via XPATH.buttonByText
  exportButton: '[data-testid="export-button"]',
  importButton: '[data-testid="import-button"]',
  downloadCsvButton: '[data-testid="download-csv"], a[href*=".csv"]',

  // Side-by-side comparison
  compareButton: '[data-testid="compare-button"]',
  versionCheckbox: (version: number) => `[data-testid="version-${version}"], input[value="${version}"]`,
  comparisonView: '[data-testid="comparison-view"]',

  // Loading/Progress
  loadingIndicator: '[data-testid="loading"], .loading, [aria-busy="true"]',
  progressBar: '[data-testid="progress"], progress, [role="progressbar"]',

  // Error states
  errorMessage: '[data-testid="error"], .error, [role="alert"]',
  retryButton: '[data-testid="retry"]',

  // Modal dialogs
  modal: '[role="dialog"], [data-testid="modal"]',
  modalClose: '[data-testid="modal-close"], button[aria-label="Close"]',
  confirmButton: '[data-testid="confirm"], button[type="submit"]',
  cancelButton: '[data-testid="cancel"], button[type="button"]',
} as const;

/**
 * XPath selectors for complex queries.
 */
export const XPATH = {
  // Find test case row by variable value
  testCaseRowByValue: (value: string) =>
    `//tr[contains(., "${value}")]`,

  // Find button by exact text
  buttonByText: (text: string) =>
    `//button[normalize-space()="${text}"]`,

  // Find button containing text
  buttonContainingText: (text: string) =>
    `//button[contains(normalize-space(), "${text}")]`,

  // Find input by label
  inputByLabel: (label: string) =>
    `//label[contains(text(), "${label}")]/following-sibling::input | //label[contains(text(), "${label}")]/..//input`,

  // Find textarea by placeholder
  textareaByPlaceholder: (placeholder: string) =>
    `//textarea[contains(@placeholder, "${placeholder}")]`,

  // Versioning XPath fallbacks
  createVersionButton: '//button[contains(text(), "Create Version") or contains(text(), "New Version") or contains(@aria-label, "version")]',
  versionDropdownTrigger: '//button[contains(@aria-label, "version") or contains(@class, "version")]',
  // Evaluate tab controls
  generateTestCaseButton: '//button[normalize-space()="Generate Test Case"]',
} as const;

/**
 * Wait for common conditions.
 */
export const WAIT_CONDITIONS = {
  networkIdle: { waitUntil: "networkidle0" as const },
  domContentLoaded: { waitUntil: "domcontentloaded" as const },
  load: { waitUntil: "load" as const },
} as const;

/**
 * Timeouts for various operations.
 */
export const TIMEOUTS = {
  short: 5000,
  medium: 15000,
  long: 30000,
  veryLong: 60000,
  login: 120000,
  // Extended timeouts for e2e demo (Claude generation can be slow)
  generation: 120000,
  evaluation: 120000,
} as const;
