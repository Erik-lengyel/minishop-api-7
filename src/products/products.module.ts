import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CacheModule } from '@nestjs/cache-manager';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { Product } from './product.entity';
import { Category } from './category.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Product, Category]),
    CacheModule.register()
  ],
  controllers: [ProductsController],
  providers: [ProductsService],
  exports: [ProductsService] // Це важливо, щоб інші модулі його бачили
})
export class ProductsModule {}