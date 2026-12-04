# API Performance Optimization Plan

## Issues Identified

### 1. **MongoDB Connection & Pooling**
- Current pool size: 10 (may be too small for production)
- Connection timeout: 5s (may cause failures under load)
- No connection warmup on server start

### 2. **Missing/Suboptimal Database Indexes**
- Order queries need compound indexes for common filters
- Product category + availability queries not fully optimized
- Text search on products may be slow without proper index

### 3. **N+1 Query Problems**
- `listOrders` → loads orders, then payments in separate query
- `listProductsAdmin` → loads products, then counts recipes separately
- `getPublicProducts` → populates category for each product

### 4. **Inefficient Caching**
- Only landing page cached (2 min TTL)
- Frequently accessed data like categories, settings not aggressively cached
- No request-level caching (same data fetched multiple times in one request)

### 5. **Large Payload Sizes**
- `/api/public/landing` returns everything (settings, categories, products, reviews, gallery)
- No pagination on orders list
- No field selection (always returns full documents)

### 6. **Service Layer Inefficiencies**
- Multiple `countDocuments` calls
- Repeated `findOne` for same document
- No batching of related queries

## Optimization Strategy

### Phase 1: Quick Wins (Immediate Impact)
1. Increase MongoDB pool size
2. Add missing compound indexes
3. Implement aggressive caching for static/slow-changing data
4. Reduce payload sizes

### Phase 2: Query Optimization (Medium Effort)
1. Eliminate N+1 queries with aggregation
2. Add projection to limit fields returned
3. Optimize population strategies
4. Batch related queries

### Phase 3: Architecture (Long-term)
1. Add request-level caching middleware
2. Implement query result streaming for large datasets
3. Add database read replicas for scaling
4. Consider CDN for static API responses

## Implementation Files Created
- `PERFORMANCE_IMPROVEMENTS.md` - detailed changes with code
- Migration scripts for new indexes
