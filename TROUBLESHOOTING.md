# Troubleshooting Guide

## Failed to Fetch Error in UI

### Symptoms
- UI shows "Failed to fetch" when submitting requests
- Network tab shows CORS errors or connection refused

### Root Causes & Solutions

#### 1. Server Not Running
**Check**: Is the server running on port 3000?

```bash
# Start the server
npm run build
npm start
```

**Verify**: Open http://localhost:3000 in browser
- Should see the Workflow Decision Platform UI
- Check browser console for errors

#### 2. Port Already in Use
**Check**: Is port 3000 already in use?

```bash
# On Windows
netstat -ano | findstr :3000

# On Mac/Linux
lsof -i :3000
```

**Solution**: Use a different port
```bash
PORT=3001 npm start
```

Then update the UI to use the new port by editing `public/app.js`:
```javascript
const API_BASE = 'http://localhost:3001/api/v1';
```

#### 3. CORS Issues
**Check**: Browser console shows CORS error

**Solution**: Already fixed in the code! The server now includes:
```javascript
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, X-Idempotency-Key');
  
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  
  next();
});
```

#### 4. API Endpoint Not Found
**Check**: Console shows 404 errors

**Solution**: Verify API routes are registered
```bash
# Test health endpoint
curl http://localhost:3000/api/v1/health
```

Should return:
```json
{"status":"healthy","timestamp":"2026-03-12T..."}
```

#### 5. Configuration Files Missing
**Check**: Server logs show "Cannot find module"

**Solution**: Ensure config files exist
```bash
ls config/workflows/
# Should show:
# - loan-application.json
# - claim-processing.json
# - employee-onboarding.json
```

## Common Issues & Fixes

### Issue: "Cannot find module 'fs'"
**Cause**: TypeScript compilation issue
**Fix**: 
```bash
npm run build
npm start
```

### Issue: "Port 3000 is already in use"
**Cause**: Another process using port 3000
**Fix**:
```bash
# Kill process on port 3000
# Windows
taskkill /PID <PID> /F

# Mac/Linux
kill -9 <PID>

# Or use different port
PORT=3001 npm start
```

### Issue: "Cannot find workflow: loan-application"
**Cause**: Config file not found or wrong path
**Fix**: Check config directory
```bash
ls -la config/workflows/
```

### Issue: Tests failing
**Cause**: Dependencies not installed
**Fix**:
```bash
npm install
npm test
```

### Issue: "Cannot find type definitions"
**Cause**: TypeScript configuration issue
**Fix**:
```bash
npm install
npm run build
```

## Testing the API

### Using Curl
```bash
# Test health
curl http://localhost:3000/api/v1/health

# Submit request
curl -X POST http://localhost:3000/api/v1/process \
  -H "Content-Type: application/json" \
  -d '{
    "workflowName": "loan-application",
    "data": {
      "applicantId": "ABCD1234",
      "amount": 50000,
      "creditScore": 750,
      "income": 100000
    }
  }'
```

### Using Browser Console
```javascript
// Test API
fetch('http://localhost:3000/api/v1/health')
  .then(r => r.json())
  .then(d => console.log(d))
  .catch(e => console.error(e));
```

## Debugging Steps

### 1. Check Server Logs
```bash
# Watch logs in real-time
tail -f logs/combined.log

# Check error logs
tail -f logs/error.log
```

### 2. Enable Debug Logging
```bash
LOG_LEVEL=debug npm start
```

### 3. Check Network Tab
1. Open browser DevTools (F12)
2. Go to Network tab
3. Submit a request
4. Check request/response details
5. Look for error messages

### 4. Test Individual Components
```bash
# Test schema validation
npm test -- --testPathPattern=invalid-input

# Test rules engine
npm test -- --testPathPattern=rules-engine

# Test external dependencies
npm test -- --testPathPattern=external-dependency
```

## Performance Issues

### Slow Requests
**Check**: 
- External dependency timeouts
- Database queries (if using DB)
- Rule evaluation complexity

**Solution**:
- Increase timeout in config
- Optimize rules
- Add caching

### High Memory Usage
**Check**: 
- In-memory storage growing
- Audit logs accumulating

**Solution**:
- Implement log rotation
- Archive old requests
- Use database instead of in-memory

## Production Deployment Issues

### Issue: "Cannot connect to database"
**Fix**: Check database connection string
```bash
DATABASE_URL=postgresql://user:pass@host/db npm start
```

### Issue: "Authentication failed"
**Fix**: Verify JWT secret
```bash
JWT_SECRET=your-secret npm start
```

### Issue: "Rate limit exceeded"
**Fix**: Check rate limiting configuration
```bash
RATE_LIMIT=100 npm start
```

## Getting Help

### Check Logs
```bash
# View all logs
cat logs/combined.log

# View errors only
cat logs/error.log

# Follow logs in real-time
tail -f logs/combined.log
```

### Check Configuration
```bash
# Verify platform config
cat config/platform.json

# Verify workflow config
cat config/workflows/loan-application.json

# Verify simulation config
cat config/simulation.json
```

### Run Tests
```bash
# Run all tests
npm test

# Run specific test
npm test -- --testNamePattern="Happy Path"

# Run with coverage
npm test -- --coverage
```

### Check API Status
```bash
# Health check
curl http://localhost:3000/api/v1/health

# Check manual review queue
curl http://localhost:3000/api/v1/manual-review
```

## Browser Console Debugging

### Check API Base URL
```javascript
console.log('API Base:', API_BASE);
```

### Test Fetch
```javascript
fetch(API_BASE + '/health')
  .then(r => r.json())
  .then(d => console.log('Success:', d))
  .catch(e => console.error('Error:', e));
```

### Check Request Format
```javascript
const request = {
  workflowName: 'loan-application',
  data: {
    applicantId: 'ABCD1234',
    amount: 50000,
    creditScore: 750,
    income: 100000
  }
};

console.log('Request:', JSON.stringify(request, null, 2));
```

## Quick Fixes Checklist

- [ ] Server is running (`npm start`)
- [ ] Port 3000 is available
- [ ] Config files exist in `config/workflows/`
- [ ] Dependencies installed (`npm install`)
- [ ] Project built (`npm run build`)
- [ ] No TypeScript errors (`npm run build`)
- [ ] Tests pass (`npm test`)
- [ ] API responds to health check
- [ ] Browser console shows no errors
- [ ] Network tab shows successful requests

## Still Having Issues?

1. **Check the logs**: `tail -f logs/combined.log`
2. **Review ARCHITECTURE.md**: Understand system design
3. **Check test files**: See usage examples
4. **Review config files**: Verify configuration
5. **Run tests**: `npm test`

## Support Resources

- **README.md** - Quick start guide
- **SETUP.md** - Installation guide
- **ARCHITECTURE.md** - System design
- **Test files** - Usage examples
- **Config files** - Configuration examples
- **Examples** - Sample requests and responses
