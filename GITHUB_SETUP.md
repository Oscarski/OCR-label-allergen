# GitHub Infrastructure Setup Guide

This guide will help you set up the complete GitHub infrastructure for the Document OCR Allergen Analyzer project.

## 1. Repository Setup

### Initial Commit
```bash
# Add all files to git
git add .

# Create initial commit
git commit -m "Initial commit: Document OCR Allergen Analyzer

- Next.js 15 application with TypeScript
- OCR processing with Tesseract.js and Mistral API
- OpenAI LLM integration for allergen analysis
- Multi-language allergen detection
- File upload and processing capabilities
- Export and sharing functionality
- Comprehensive test suite
- CI/CD pipeline with GitHub Actions"

# Push to GitHub (replace with your repository URL)
git remote add origin https://github.com/yourusername/document-ocr.git
git branch -M main
git push -u origin main
```

## 2. GitHub Actions CI/CD Pipeline

The project includes two GitHub Actions workflows:

### CI/CD Pipeline (`.github/workflows/ci.yml`)
- **Triggers**: Push to main/develop, Pull requests to main
- **Jobs**:
  - **Test**: Runs on Node.js 18.x and 20.x
    - Linting with ESLint
    - Unit tests with Jest
    - Build verification
  - **Deploy**: Deploys to Vercel on main branch pushes

### Security Audit (`.github/workflows/security.yml`)
- **Triggers**: Weekly schedule, push to main, PRs to main
- **Features**:
  - npm audit for vulnerabilities
  - audit-ci for known security issues
  - Configurable security levels

## 3. Environment Variables & Secrets

### Required GitHub Secrets
Set these in your GitHub repository settings under Settings > Secrets and variables > Actions:

```
# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key_here

# Vercel Deployment (if using Vercel)
VERCEL_TOKEN=your_vercel_token
VERCEL_ORG_ID=your_vercel_org_id
VERCEL_PROJECT_ID=your_vercel_project_id

# Application URL
NEXT_PUBLIC_APP_URL=https://your-app-domain.com
```

### Optional Secrets
```
# Mistral API (for enhanced OCR)
MISTRAL_API_KEY=your_mistral_api_key_here
```

## 4. Deployment Options

### Option A: Vercel (Recommended)
1. **Connect to Vercel**:
   ```bash
   npm install -g vercel
   vercel login
   vercel link
   ```

2. **Configure Environment Variables** in Vercel dashboard:
   - `OPENAI_API_KEY`
   - `MISTRAL_API_KEY` (optional)
   - `NEXT_PUBLIC_APP_URL`

3. **Deploy**:
   ```bash
   vercel --prod
   ```

### Option B: Other Platforms
- **Netlify**: Use `npm run build` and deploy the `out` folder
- **Railway**: Connect GitHub repository and set environment variables
- **DigitalOcean App Platform**: Similar to Railway

## 5. Branch Protection Rules

Set up branch protection for the `main` branch:

1. Go to Settings > Branches
2. Add rule for `main` branch:
   - ✅ Require a pull request before merging
   - ✅ Require status checks to pass before merging
   - ✅ Require branches to be up to date before merging
   - ✅ Include administrators
   - ✅ Restrict pushes that create files larger than 100MB

## 6. Issue Templates

Create `.github/ISSUE_TEMPLATE/` directory with:

### Bug Report Template
```markdown
---
name: Bug report
about: Create a report to help us improve
title: '[BUG] '
labels: bug
assignees: ''
---

**Describe the bug**
A clear and concise description of what the bug is.

**To Reproduce**
Steps to reproduce the behavior:
1. Go to '...'
2. Click on '....'
3. Scroll down to '....'
4. See error

**Expected behavior**
A clear and concise description of what you expected to happen.

**Screenshots**
If applicable, add screenshots to help explain your problem.

**Environment:**
 - OS: [e.g. iOS]
 - Browser [e.g. chrome, safari]
 - Version [e.g. 22]

**Additional context**
Add any other context about the problem here.
```

### Feature Request Template
```markdown
---
name: Feature request
about: Suggest an idea for this project
title: '[FEATURE] '
labels: enhancement
assignees: ''
---

**Is your feature request related to a problem? Please describe.**
A clear and concise description of what the problem is.

**Describe the solution you'd like**
A clear and concise description of what you want to happen.

**Describe alternatives you've considered**
A clear and concise description of any alternative solutions or features you've considered.

**Additional context**
Add any other context or screenshots about the feature request here.
```

## 7. Pull Request Template

Create `.github/pull_request_template.md`:
```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix (non-breaking change which fixes an issue)
- [ ] New feature (non-breaking change which adds functionality)
- [ ] Breaking change (fix or feature that would cause existing functionality to not work as expected)
- [ ] Documentation update

## Testing
- [ ] Tests pass locally
- [ ] New tests added for new functionality
- [ ] Manual testing completed

## Checklist
- [ ] Code follows project style guidelines
- [ ] Self-review completed
- [ ] Documentation updated (if needed)
- [ ] No console.log statements left in code
```

## 8. Code Quality

### Pre-commit Hooks (Optional)
```bash
npm install --save-dev husky lint-staged
npx husky install
npx husky add .husky/pre-commit "npx lint-staged"
```

Add to `package.json`:
```json
{
  "lint-staged": {
    "*.{js,jsx,ts,tsx}": ["eslint --fix", "git add"],
    "*.{json,md}": ["prettier --write", "git add"]
  }
}
```

## 9. Monitoring & Analytics

### Error Tracking
Consider integrating:
- **Sentry**: For error tracking and performance monitoring
- **LogRocket**: For session replay and debugging

### Analytics
- **Vercel Analytics**: Built-in with Vercel deployment
- **Google Analytics**: For user behavior tracking

## 10. Security Best Practices

1. **Dependency Updates**: Regular `npm audit` and updates
2. **Environment Variables**: Never commit sensitive data
3. **API Rate Limiting**: Implement rate limiting for API endpoints
4. **File Upload Security**: Validate file types and sizes
5. **CORS Configuration**: Proper CORS settings for production

## 11. Performance Optimization

1. **Image Optimization**: Use Next.js Image component
2. **Bundle Analysis**: Regular bundle size monitoring
3. **Caching**: Implement proper caching strategies
4. **CDN**: Use CDN for static assets

## 12. Documentation

- Keep README.md updated
- Document API endpoints
- Maintain CHANGELOG.md
- Add inline code documentation

## Next Steps

1. ✅ Set up GitHub repository
2. ✅ Configure GitHub Actions
3. ✅ Set up environment variables
4. ✅ Deploy to production
5. ✅ Configure monitoring
6. ✅ Set up branch protection
7. ✅ Create issue/PR templates

Your Document OCR Allergen Analyzer is now ready for production deployment!
