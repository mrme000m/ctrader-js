# Contributing to ctrader-js

Thank you for your interest in contributing to ctrader-js! This document provides guidelines and information for contributors.

## Table of Contents

- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [Code Style and Guidelines](#code-style-and-guidelines)
- [Testing](#testing)
- [Documentation](#documentation)
- [Submitting Changes](#submitting-changes)
- [Bug Reports](#bug-reports)
- [Feature Requests](#feature-requests)
- [Community Guidelines](#community-guidelines)

## Getting Started

### Prerequisites

- Node.js 18 or higher
- Git
- A code editor (VS Code recommended)
- Access to cTrader Open API (for testing)

### Fork and Clone

1. Fork the repository on GitHub
2. Clone your fork locally:
   ```bash
   git clone https://github.com/your-username/ctrader-js.git
   cd ctrader-js
   ```
3. Add the upstream repository:
   ```bash
   git remote add upstream https://github.com/original-repo/ctrader-js.git
   ```

## Development Setup

### Installation

```bash
# Install dependencies (if any)
npm install

# or if using yarn
yarn install
```

### Environment Configuration

Create a `.env` file for testing:

```env
CTRADER_CLIENT_ID=your_test_CTRADER_CLIENT_ID
CTRADER_CLIENT_SECRET=your_test_CTRADER_CLIENT_SECRET
CTRADER_ACCESS_TOKEN=your_test_CTRADER_ACCESS_TOKEN
ENV=demo
DEBUG=1
```

**Important:** Never commit your `.env` file or include real credentials in pull requests.

### Running Tests

```bash
# Run all tests
npm test

# Run tests with verbose output
npm run test:verbose

# Run specific test file
node --test tests/integration.test.js
```

### Running Examples

```bash
# Run account info example
npm run example:info

# Run place order example
npm run example:trade

# Run streaming example
npm run example:stream
```

## Code Style and Guidelines

### JavaScript Standards

- Use ES6+ features and modern JavaScript patterns
- Use ES6 modules (`import`/`export`)
- Follow the existing code style in the project
- Use JSDoc comments for all public methods and classes

### Example Code Style

```javascript
/**
 * Example of properly documented function
 * @param {string} param1 - Description of parameter 1
 * @param {number} param2 - Description of parameter 2
 * @returns {Promise<Object>} Description of return value
 * @throws {CTraderError} When something goes wrong
 */
async function exampleFunction(param1, param2) {
  // Use const/let instead of var
  const result = await someOperation(param1, param2);
  
  // Use meaningful variable names
  const processedResult = processResult(result);
  
  return processedResult;
}
```

### Naming Conventions

- **Files**: kebab-case (`trading-client.js`)
- **Classes**: PascalCase (`CTraderClient`)
- **Functions/Variables**: camelCase (`getAccountInfo`)
- **Constants**: UPPER_SNAKE_CASE (`MAX_RETRIES`)
- **Events**: kebab-case (`spot`, `execution`)

### Error Handling

- Always handle errors appropriately
- Use the `CTraderError` class for API-related errors
- Provide meaningful error messages
- Log errors for debugging

```javascript
try {
  const result = await client.someMethod();
  return result;
} catch (error) {
  if (error instanceof CTraderError) {
    console.error(`API Error: ${error.errorCode} - ${error.description}`);
    throw error;
  }
  console.error('Unexpected error:', error.message);
  throw new CTraderError('UNEXPECTED_ERROR', error.message);
}
```

### Async/Await

- Prefer async/await over Promise chains
- Always handle promise rejections
- Use try/catch blocks for error handling

## Testing

### Test Structure

Tests are located in the `tests/` directory:

- `integration.test.js` - Integration tests with real API calls
- `unit/` - Unit tests for individual modules (when added)

### Writing Tests

```javascript
// Example test structure
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { CTraderClient } from '../index.js';

describe('CTraderClient', () => {
  test('should connect successfully', async () => {
    const client = new CTraderClient({
      clientId: process.env.CTRADER_CLIENT_ID,
      clientSecret: process.env.CTRADER_CLIENT_SECRET,
      env: 'demo',
    });
    
    await client.connect();
    assert.strictEqual(client.connected, true);
    
    await client.disconnect();
    assert.strictEqual(client.connected, false);
  });
  
  test('should handle authentication errors', async () => {
    const client = new CTraderClient({
      clientId: 'invalid_id',
      clientSecret: 'invalid_secret',
      env: 'demo',
    });
    
    try {
      await client.connect();
      assert.fail('Should have thrown an error');
    } catch (error) {
      assert(error instanceof CTraderError);
      assert.strictEqual(error.errorCode, 'AUTHENTICATION_FAILED');
    }
  });
});
```

### Test Coverage

- Aim for high test coverage on critical paths
- Test both success and error scenarios
- Mock external dependencies when appropriate
- Use real API calls for integration tests (with test credentials)

## Documentation

### Code Documentation

- Use JSDoc comments for all public APIs
- Document parameters, return values, and possible errors
- Include usage examples in complex methods

### README Updates

- Update the README.md when adding new features
- Keep the API reference section current
- Include new examples in the documentation

### Documentation Files

Documentation is maintained in the `docs/` directory:

- `GETTING_STARTED.md` - Setup and basic usage
- `API_REFERENCE.md` - Complete API documentation
- `EXAMPLES.md` - Usage examples and tutorials
- `ERROR_HANDLING.md` - Error handling guide
- `ARCHITECTURE.md` - Technical architecture

## Submitting Changes

### Branch Strategy

1. Create a new branch for your feature or bugfix:
   ```bash
   git checkout -b feature/your-feature-name
   # or
   git checkout -b fix/your-bugfix-name
   ```

2. Make your changes and commit them:
   ```bash
   git add .
   git commit -m "feat: add new trading feature"
   ```

3. Push to your fork:
   ```bash
   git push origin feature/your-feature-name
   ```

### Commit Message Format

Use conventional commit messages:

- `feat:` - New features
- `fix:` - Bug fixes
- `docs:` - Documentation changes
- `style:` - Code style changes (formatting, etc.)
- `refactor:` - Code refactoring
- `test:` - Adding or updating tests
- `chore:` - Maintenance tasks

Examples:
```
feat: add support for trailing stop loss
fix: handle connection timeout properly
docs: update API reference for new methods
test: add integration tests for order management
```

### Pull Request Process

1. Ensure your code follows the project's style guidelines
2. Add tests for new functionality
3. Update documentation as needed
4. Ensure all tests pass
5. Submit a pull request with a clear description

### Pull Request Template

```markdown
## Description
Brief description of the changes made.

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
- [ ] All tests pass
- [ ] New tests added for new functionality
- [ ] Manual testing completed

## Checklist
- [ ] Code follows project style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
- [ ] Commit messages follow conventional format
```

## Bug Reports

### Reporting Bugs

When reporting bugs, please include:

1. **Environment Information**
   - Node.js version
   - Operating system
   - ctrader-js version

2. **Steps to Reproduce**
   - Clear, step-by-step instructions
   - Code example that demonstrates the issue
   - Expected vs. actual behavior

3. **Error Messages**
   - Complete error stack traces
   - Any relevant console output

4. **Additional Context**
   - Any other relevant information
   - Possible solutions you've tried

### Bug Report Template

```markdown
## Bug Description
Clear and concise description of the bug.

## Environment
- Node.js version: [e.g. 18.17.0]
- OS: [e.g. macOS 13.0]
- ctrader-js version: [e.g. 1.0.0]

## Steps to Reproduce
1. Go to '...'
2. Click on '....'
3. Scroll down to '....'
4. See error

## Expected Behavior
A clear description of what you expected to happen.

## Actual Behavior
A clear description of what actually happened.

## Error Messages
Include any error messages or stack traces.

## Additional Context
Add any other context about the problem here.
```

## Feature Requests

### Requesting Features

When requesting new features:

1. **Use Case**: Describe the problem you're trying to solve
2. **Proposed Solution**: How you envision the feature working
3. **Alternatives**: Any alternative solutions you've considered
4. **Implementation**: Any thoughts on implementation (if applicable)

### Feature Request Template

```markdown
## Feature Description
Clear and concise description of the feature.

## Use Case
Describe the problem this feature would solve.

## Proposed Solution
How do you envision this feature working?

## Alternatives
What alternative solutions have you considered?

## Additional Context
Add any other context or screenshots about the feature request here.
```

## Community Guidelines

### Code of Conduct

- Be respectful and inclusive
- Welcome newcomers and help them learn
- Focus on constructive feedback
- Assume good intentions
- Keep discussions professional and on-topic

### Getting Help

- Check existing documentation and issues first
- Use GitHub discussions for questions
- Be patient when waiting for responses
- Help others when you can

### Communication Channels

- **GitHub Issues**: Bug reports and feature requests
- **GitHub Discussions**: General questions and community discussion
- **Pull Requests**: Code contributions and reviews

## Development Tips

### Debugging

- Use the `debug: true` option in CTraderClient for verbose logging
- Use Node.js debugger for complex issues
- Log relevant information without exposing sensitive data

### Performance

- Be mindful of API rate limits
- Use appropriate error handling and retry logic
- Consider connection pooling for high-throughput applications

### Security

- Never commit credentials or sensitive data
- Use environment variables for configuration
- Validate all inputs and outputs
- Follow security best practices

## Release Process

### Versioning

This project follows semantic versioning (SemVer):
- **MAJOR**: Breaking changes
- **MINOR**: New features (backward compatible)
- **PATCH**: Bug fixes (backward compatible)

### Release Checklist

1. Update version in package.json
2. Update CHANGELOG.md
3. Update documentation if needed
4. Tag the release
5. Create GitHub release

## Recognition

Contributors are recognized in:
- README.md contributors section
- Release notes
- Git commit history

Thank you for contributing to ctrader-js! Your contributions help make this project better for everyone.