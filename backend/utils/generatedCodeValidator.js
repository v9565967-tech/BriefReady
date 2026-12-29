/**
 * Static validator for generated React + Vite project files.
 * Never executes any generated code inside the BriefReady backend.
 */
const REQUIRED_FILES = ['package.json', 'index.html'];
const ENTRY_CANDIDATES = ['src/main.jsx', 'src/main.tsx', 'src/index.jsx', 'src/index.tsx'];
const APP_CANDIDATES = ['src/App.jsx', 'src/App.tsx'];

const FORBIDDEN_PATTERNS = [
  /process\.env\.(MONGO_URI|MONGODB_URI|JWT_SECRET|WEBHOOK_SECRET|GEMINI_API_KEY)/i,
  /child_process/i,
  /\beval\s*\(/,
  /new\s+Function\s*\(/,
];

const validateGeneratedProjectFiles = (filesInput) => {
  if (!filesInput || typeof filesInput !== 'object') {
    return { valid: false, errors: ['Generated files must be a non-empty object or array.'], pages: [] };
  }

  const fileMap = Array.isArray(filesInput)
    ? filesInput.reduce((acc, item) => {
        if (item && typeof item.file === 'string' && typeof item.data === 'string') {
          acc[item.file.replace(/^\/+/, '')] = item.data;
        }
        return acc;
      }, {})
    : Object.entries(filesInput).reduce((acc, [key, val]) => {
        if (typeof val === 'string') {
          acc[key.replace(/^\/+/, '')] = val;
        }
        return acc;
      }, {});

  const filePaths = Object.keys(fileMap);
  const errors = [];

  for (const required of REQUIRED_FILES) {
    if (!filePaths.includes(required)) {
      errors.push(`Missing required file: ${required}`);
    }
  }

  if (!ENTRY_CANDIDATES.some((candidate) => filePaths.includes(candidate))) {
    errors.push(`Missing React entry file (${ENTRY_CANDIDATES.join(' or ')})`);
  }

  if (!APP_CANDIDATES.some((candidate) => filePaths.includes(candidate))) {
    errors.push(`Missing root App component (${APP_CANDIDATES.join(' or ')})`);
  }

  if (fileMap['package.json']) {
    try {
      const pkg = JSON.parse(fileMap['package.json']);
      if (!pkg.dependencies || !pkg.dependencies.react) {
        errors.push('package.json must include react in dependencies.');
      }
      if (!pkg.scripts || !pkg.scripts.build) {
        errors.push('package.json must include a build script.');
      }
    } catch {
      errors.push('package.json is not valid JSON.');
    }
  }

  for (const [filePath, content] of Object.entries(fileMap)) {
    for (const pattern of FORBIDDEN_PATTERNS) {
      if (pattern.test(content)) {
        errors.push(`Forbidden pattern (${pattern.source}) detected in ${filePath}`);
      }
    }
  }

  const pages = filePaths
    .filter((p) => /^src\/(pages|views|components)\/.*\.(jsx|tsx)$/.test(p))
    .map((p) => p.replace(/^src\//, ''));

  return {
    valid: errors.length === 0,
    errors,
    pages: pages.length > 0 ? pages : ['App.jsx'],
    fileCount: filePaths.length,
  };
};

module.exports = {
  validateGeneratedProjectFiles,
};
