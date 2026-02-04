// src/shared/common/cache/cache.module.ts
import { Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';

@Module({
    imports: [
        CacheModule.register({
            ttl: 600,        // default TTL
            max: 1000,       // max items
            isGlobal: true,  // 🔑 GLOBAL
        }),
    ],
})
export class SharedCacheModule { }
