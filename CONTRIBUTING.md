# Contributing to Coinshift Indexer

Thank you for your interest in contributing! This document provides guidelines and instructions for contributing to the Coinshift Indexer project.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Process](#development-process)
- [Coding Guidelines](#coding-guidelines)
- [Commit Messages](#commit-messages)
- [Pull Request Process](#pull-request-process)
- [Testing](#testing)
- [Documentation](#documentation)
- [Issue Reporting](#issue-reporting)

## Code of Conduct

This project adheres to a Contributor Code of Conduct. By participating, you are expected to:

- Use welcoming and inclusive language
- Be respectful of differing opinions and experiences
- Accept constructive criticism gracefully
- Focus on what is best for the community
- Show empathy towards other community members

## Getting Started

### Prerequisites

- **Node.js** 18.x or higher
- **npm** 8.x or higher
- **Git** 2.x or higher
- **AWS Account** (for testing AWS integrations)

### Fork and Clone

```bash
# Fork the repository on GitHub

# Clone your fork
git clone https://github.com/YOUR_USERNAME/coinshift-indexer.git
cd coinshift-indexer

# Add upstream remote
git remote add upstream https://github.com/ORIGINAL_OWNER/coinshift-indexer.git
```

### Install Dependencies

```bash
npm install
```

### Create Development Branch

```bash
# Fetch latest changes from upstream
git fetch upstream

# Create branch from latest upstream main
git checkout -b feature/your-feature-name upstream/main
```

**Branch Naming Convention:**
- Feature: `feature/description`
- Bug fix: `fix/description`
- Documentation: `docs/description`
- Test: `test/description`
- Performance: `perf/description`

## Development Process

### 1. Make Changes

Write your code following the [Coding Guidelines](#coding-guidelines).

```bash
# View changes
git status

# Stage changes
git add src/path/to/modified/file.ts

# Or stage all
git add .
```

### 2. Run Tests Locally

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

**Expected Coverage:**
- Statements: > 80%
- Branches: > 75%
- Functions: > 80%
- Lines: > 80%

### 3. Lint Code

```bash
# Check for linting issues
npm run lint

# Auto-fix issues
npm run lint:fix

# Format code
npm run format

# Type check
npm run type-check
```

### 4. Build

```bash
# Build TypeScript
npm run build

# Verify build succeeds
npm run build:check
```

### 5. Commit Changes

```bash
# Commit with descriptive message
git commit -m "feat: add new feature description"
```

See [Commit Messages](#commit-messages) for guidelines.

### 6. Push Changes

```bash
# Push to your fork
git push origin feature/your-feature-name
```

### 7. Create Pull Request

Go to GitHub and create a PR. See [Pull Request Process](#pull-request-process).

## Coding Guidelines

### TypeScript

- Use strict mode (`"strict": true` in tsconfig)
- Use meaningful variable names
- Avoid `any` types; be specific with types
- Use interfaces for object types
- Document complex logic with comments

**Example:**

```typescript
// Good
interface IndexingRequest {
  accountAddress: string;
  chainId: number;
  type: 'immediate' | 'delayed';
}

export async function createIndexingRequest(
  request: IndexingRequest
): Promise<void> {
  // Implementation
}

// Bad
async function create(req: any): Promise<any> {
  // Implementation
}
```

### Code Style

```typescript
// Use 2-space indentation
function foo() {
  return 'value';
}

// Use const by default, let when reassignment needed
const immutable = 'constant';
let mutable = 'variable';

// Use arrow functions
const fn = () => 'result';

// Use template literals
const message = `Hello ${name}`;

// Use object shorthand
const obj = { name, age };

// Use destructuring
const { name, age } = person;

// Use async/await
async function fetch() {
  const data = await getData();
  return data;
}
```

### Error Handling

```typescript
// Always handle errors
try {
  const result = await apiCall();
  return result;
} catch (error) {
  logger.error('Operation failed', { error });
  throw new Error('Descriptive error message');
}

// Use specific error types
class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}
```

### Logging

Use Pino for all logging:

```typescript
import { logger } from '../config/logger';

// Log levels: debug, info, warn, error
logger.debug('Debug message', { context: 'data' });
logger.info('Informational message', { context: 'data' });
logger.warn('Warning message', { context: 'data' });
logger.error('Error message', { error, context: 'data' });
```

### Comments

```typescript
// Use comments sparingly; prefer self-documenting code
// Complex logic needs explanation
// TODO: items for future work
// FIXME: known issues
// NOTE: important context
```

### Testing

```typescript
// Write tests for all public functions
describe('Service', () => {
  it('should return correct result', () => {
    const result = service.method();
    expect(result).toBe('expected');
  });

  it('should handle errors gracefully', async () => {
    await expect(service.failingMethod()).rejects.toThrow();
  });
});
```

## Commit Messages

Write clear, concise commit messages following the Conventional Commits format:

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

- `feat`: A new feature
- `fix`: A bug fix
- `docs`: Documentation only
- `style`: Changes that don't affect functionality (formatting, etc.)
- `refactor`: Code refactoring without feature changes
- `perf`: Performance improvement
- `test`: Adding or updating tests
- `chore`: Build process, dependencies, etc.

### Scopes

- `api` - HTTP API layer
- `indexing` - Indexing services
- `blockexplorer` - Etherscan integration
- `quicknode` - QuickNode integration
- `storage` - Database/storage layer
- `config` - Configuration
- `docs` - Documentation

### Examples

```bash
# Good commits
git commit -m "feat(indexing): add support for ERC1155 events"
git commit -m "fix(blockexplorer): handle rate limit errors correctly"
git commit -m "docs: update README with deployment instructions"
git commit -m "perf(storage): optimize database queries"
git commit -m "test(api): add integration tests for indexing endpoint"
git commit -m "refactor(indexing): extract pagination logic"

# Bad commits
git commit -m "fix stuff"
git commit -m "updated code"
git commit -m "various changes"
```

## Pull Request Process

### Before Submitting PR

1. **Update from upstream:**
   ```bash
   git fetch upstream
   git rebase upstream/main
   ```

2. **Run full test suite:**
   ```bash
   npm test
   npm run lint
   npm run build
   npm run type-check
   ```

3. **Update documentation** if needed

4. **Verify all tests pass** and coverage is maintained

### PR Title and Description

**Title Format:**
```
[TYPE] Concise description (e.g., [FEATURE] Add ERC1155 support)
```

**Description Template:**
```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix (non-breaking)
- [ ] New feature (non-breaking)
- [ ] Breaking change
- [ ] Documentation update

## Related Issues
Closes #(issue number)

## Testing
- [ ] Added unit tests
- [ ] Added integration tests
- [ ] All tests pass locally
- [ ] Tested on supported networks

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Comments added for complex logic
- [ ] Documentation updated
- [ ] No new warnings generated
- [ ] Test coverage maintained (>80%)
```

### Review Process

1. **Automated Checks:**
   - GitHub Actions will run tests
   - Linting and type checking
   - Code coverage verification

2. **Manual Review:**
   - Maintainers will review code
   - Feedback may be requested
   - Discussion on design decisions

3. **Approval:**
   - At least one approval required
   - All CI checks must pass
   - No conflicts with main branch

4. **Merge:**
   - Squash commits into single commit
   - Merge to main branch
   - Delete feature branch

### Handling Feedback

When reviewers request changes:

```bash
# Make requested changes
# Commit with appropriate message
git commit -m "fix: address PR feedback"

# Push updates
git push origin feature/your-feature-name

# Do NOT force push unless asked
```

## Testing

### Test Structure

```typescript
// src/services/__tests__/service.test.ts
describe('ServiceName', () => {
  describe('method', () => {
    it('should return expected result', () => {
      // Arrange
      const input = 'test';

      // Act
      const result = service.method(input);

      // Assert
      expect(result).toBe('expected');
    });

    it('should handle errors', () => {
      // Test error scenarios
    });
  });
});
```

### Running Tests

```bash
# All tests
npm test

# Specific test file
npm test -- services/indexing

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage
```

### Coverage Requirements

- Minimum 80% overall coverage
- 75% branch coverage
- No coverage decrease on main
- 100% coverage for critical paths

## Documentation

### README.md Updates

Update README if your changes affect:
- Installation process
- Configuration
- API endpoints
- Architecture
- Supported features

### Code Documentation

```typescript
/**
 * Creates a new indexing request
 *
 * @param accountAddress - The account to index
 * @param chainIds - Array of chain IDs to index across
 * @returns Promise that resolves when request is created
 * @throws {ValidationError} If address or chains are invalid
 *
 * @example
 * ```typescript
 * await indexingConsumer.createIndexingRequest(
 *   '0x...',
 *   [1, 10, 137]
 * );
 * ```
 */
export async function createIndexingRequest(
  accountAddress: string,
  chainIds: number[]
): Promise<void> {
  // Implementation
}
```

### API Documentation

If adding/changing API endpoints, update [API.md](./API.md):
- New endpoints
- Request/response format
- Examples
- Error cases

### Architecture Documentation

If making significant architectural changes, update [ARCHITECTURE.md](./ARCHITECTURE.md):
- Component changes
- Data flow modifications
- New design patterns

## Issue Reporting

### Bug Reports

Use the bug report template:

```markdown
**Environment**
- Node.js version:
- npm version:
- OS:

**Description**
Clear description of the bug

**Steps to Reproduce**
1. Step one
2. Step two
3. Step three

**Expected Behavior**
What should happen

**Actual Behavior**
What actually happens

**Logs/Error Messages**
```
error message here
```

**Additional Context**
Any other relevant information
```

### Feature Requests

Use the feature request template:

```markdown
**Is your feature request related to a problem?**
Description of the problem

**Describe the Solution**
How should this work?

**Benefits**
Why is this useful?

**Additional Context**
Any other information
```

## Getting Help

- **Questions**: Open a discussion on GitHub
- **Issues**: Check existing issues before creating new ones
- **Documentation**: Review [ARCHITECTURE.md](./ARCHITECTURE.md), [SETUP.md](./SETUP.md)
- **Chat**: Look for community Discord/Slack channels

## Recognition

Contributors will be recognized in:
- GitHub commits
- Release notes
- CONTRIBUTORS.md file

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

## Development Workflow Summary

```bash
# 1. Fork and clone
git clone https://github.com/YOUR_USERNAME/coinshift-indexer.git

# 2. Create feature branch
git checkout -b feature/your-feature

# 3. Make changes and test
npm run dev
npm test
npm run lint

# 4. Commit with conventional message
git commit -m "feat(scope): description"

# 5. Push to fork
git push origin feature/your-feature

# 6. Create Pull Request on GitHub

# 7. Address feedback if needed
git commit -m "fix: address review feedback"
git push origin feature/your-feature

# 8. After merge, update local repo
git checkout main
git fetch upstream
git rebase upstream/main
```

---

**Thank you for contributing to Coinshift Indexer! 🙏**

For questions about contributing, please open a discussion on GitHub or contact the maintainers.

Last Updated: December 2024
