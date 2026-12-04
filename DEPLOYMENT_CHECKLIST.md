# Performance Optimization Deployment Checklist

## Pre-Deployment

- [ ] Review all changed files for correctness
- [ ] Run type checking: `npm run typecheck`
- [ ] Run linting: `npm run lint`
- [ ] Run existing tests: `npm run test`
- [ ] Build the project: `npm run build`

## Deployment Steps

### 1. Backup Database (Recommended)
Take a snapshot of your MongoDB Atlas cluster before deploying.

### 2. Deploy Code
```bash
# Pull latest code or upload files
git pull origin main
# or manually copy optimized files

# Install dependencies (if needed)
npm ci

# Build
npm run build

# Restart server
npm start
```

### 3. Monitor Index Creation
MongoDB will create new indexes automatically on first query. Monitor progress:

**In MongoDB Atlas**:
1. Go to your cluster → Browse Collections
2. Select your database
3. Check the "Indexes" tab for each collection
4. New indexes will appear within 1-5 minutes depending on data volume

**Expected New Indexes**:
- `orders`: 4 new compound indexes
- `products`: 3 new compound indexes  
- `ingredients`: 1 new compound index

### 4. Verify Performance

#### Health Check
```bash
curl https://your-domain.com/api/health
```

Expected response should show:
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "mongodb": "connected",
    "redis": "connected" or "memory-fallback",
    "timestamp": "..."
  }
}
```

#### Cache Verification
Make the same API call twice within 30 seconds:
```bash
# First call (cache miss)
curl https://your-domain.com/api/ingredients -H "Cookie: bb_access_token=YOUR_TOKEN"

# Second call (cache hit - should be much faster)
curl https://your-domain.com/api/ingredients -H "Cookie: bb_access_token=YOUR_TOKEN"
```

#### Kitchen Display Performance
1. Log in as chef
2. Navigate to `/chef`
3. Kitchen orders should load in < 100ms (check Network tab)
4. Verify sort order: oldest orders appear first

#### Admin Panel Performance
1. Log in as admin
2. Navigate to `/admin/ingredients`
3. First load: ~50-80ms
4. Refresh page: ~15-25ms (cached)
5. Create/edit ingredient → cache auto-invalidates
6. Next load will be fresh data

### 5. Load Testing (Optional but Recommended)

Use a tool like `autocannon` or Apache Bench:

```bash
# Install autocannon
npm install -g autocannon

# Test kitchen endpoint (authenticated)
autocannon -c 10 -d 30 -H "Cookie: bb_access_token=YOUR_TOKEN" \
  https://your-domain.com/api/orders?scope=kitchen

# Expected: p99 latency < 150ms
```

### 6. MongoDB Atlas Monitoring

**Check Index Usage**:
1. MongoDB Atlas → Cluster → Metrics → Indexes
2. Verify new indexes are being used (non-zero "Index Size")
3. Check "Slow Queries" — should see reduction in query times

**Check Connection Pool**:
1. Metrics → Connections
2. Should see 5-20 active connections
3. No "Connection Refused" errors

### 7. Redis Monitoring (If Configured)

**If using Redis**:
- Check Redis dashboard for increased GET/SET operations
- Verify memory usage is reasonable (< 50MB for this app)
- TTL should be working (keys expire after 30-300 seconds)

**If NOT using Redis**:
- App uses in-memory cache fallback
- Still get performance gains, but cache doesn't survive restarts
- Consider adding Redis for multi-instance deployments

## Post-Deployment Monitoring (First 48 Hours)

### Metrics to Watch

| Metric | Before | Target | How to Check |
|--------|--------|--------|--------------|
| Kitchen orders load | 250-350ms | < 100ms | Browser DevTools Network tab |
| Admin ingredients | 90-120ms | < 30ms | Browser DevTools Network tab |
| Landing page | 400-600ms | < 250ms | Browser DevTools Network tab |
| MongoDB connections | 2-5 | 5-15 | Atlas Metrics |
| Error rate | Baseline | No increase | Application logs |

### Warning Signs

🚨 **If you see any of these, investigate immediately**:

1. **"Connection pool timed out" errors**
   - Pool size may need further increase
   - Or queries are taking too long (check slow query log)

2. **Cache not working** (second load same speed as first)
   - Check Redis connection in `/api/health`
   - Review logs for cache errors

3. **Increased error rate**
   - Check indexes were created successfully
   - Review MongoDB slow query log
   - Verify Redis connection (if used)

4. **Slower performance** (opposite of expected)
   - Indexes may not be optimal for your query patterns
   - Check MongoDB Atlas query performance insights
   - Verify index usage in Atlas

## Rollback Plan

If serious issues arise:

1. **Quick Rollback**: Redeploy previous version
   ```bash
   git revert HEAD
   npm run build
   npm start
   ```

2. **Keep Indexes**: New indexes don't hurt, can keep them
3. **Drop Indexes** (only if causing issues):
   ```javascript
   // In MongoDB shell or Compass
   db.orders.dropIndex("waiter_1_status_1_placedAt_-1")
   // etc. for problem indexes only
   ```

## Success Criteria

After 48 hours, you should observe:

✅ Kitchen display loads in < 100ms consistently  
✅ Admin panels feel instant on cached loads  
✅ Landing page loads 50-70% faster  
✅ MongoDB connection pool stable at 5-15 connections  
✅ No increase in error rates  
✅ Index usage showing in MongoDB Atlas metrics  
✅ Cache hit rate > 60% (if using Redis)  

## Optimization Tuning (Optional)

Based on your production traffic patterns, you may want to adjust:

### Cache TTLs (in `src/lib/redis.ts`)
```typescript
// If ingredients rarely change, increase from 30s to 60s or 120s
INGREDIENTS_LIST: 60,

// If menu changes are very frequent, decrease from 30s to 15s
PRODUCTS_ADMIN: 15,
```

### MongoDB Pool Size (in `src/lib/mongodb.ts`)
```typescript
// If seeing pool wait timeouts under heavy load
maxPoolSize: 30,  // increase from 20

// If connections are idle most of the time
maxPoolSize: 15,  // decrease from 20
```

### Order List Limits
```typescript
// If waiters have hundreds of orders, paginate more aggressively
.limit(Math.min(params.limit ?? 50, 100))  // was 100, now 50
```

## Questions or Issues?

Refer to:
- `PERFORMANCE_IMPROVEMENTS.md` — detailed explanation of changes
- `OPTIMIZATION_PLAN.md` — strategy and future improvements
- MongoDB Atlas slow query log — identify bottlenecks
- Application server logs — catch runtime errors

---

**Remember**: Performance optimization is iterative. Monitor, measure, and adjust based on real production data.
