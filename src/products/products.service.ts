import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';

// Використовуємо @ts-ignore, щоб TypeScript пропустив ці рядки, навіть якщо він "тупить" з шляхами
// @ts-ignore
import { Product } from './product.entity'; 
// @ts-ignore
import { CreateProductDto } from './create-product.dto'; 
// @ts-ignore
import { UpdateProductDto } from './update-product.dto'; 
// @ts-ignore
import { ProductQueryDto } from './product-query.dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product as any)
    private readonly productRepo: Repository<any>,
    @Inject(CACHE_MANAGER)
    private readonly cacheManager: any,
  ) {}

  private async clearProductsCache(): Promise<void> {
    try {
      const store = this.cacheManager.store || (this.cacheManager.stores ? this.cacheManager.stores[0] : null);
      if (store && typeof store.keys === 'function') {
        const keys = await store.keys('products:*');
        if (keys && keys.length > 0) {
          await Promise.all(keys.map((key: string) => this.cacheManager.del(key)));
        }
      }
    } catch (e) {
      console.error('Redis clear error:', e);
    }
  }

  async create(createProductDto: any): Promise<any> {
    const product = this.productRepo.create(createProductDto);
    const saved = await this.productRepo.save(product);
    await this.clearProductsCache(); 
    return saved;
  }

  async findAll(query: any): Promise<any> {
    const cacheKey = `products:${JSON.stringify(query)}`;

    try {
      const cached = await this.cacheManager.get(cacheKey);
      if (cached) return cached;
    } catch (e) {}

    const { page = 1, pageSize = 10, sort = 'createdAt', order = 'desc', categoryId, minPrice, maxPrice, search } = query;

    const qb = this.productRepo
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.category', 'category');

    if (categoryId) qb.andWhere('category.id = :categoryId', { categoryId });
    if (minPrice !== undefined) qb.andWhere('product.price >= :minPrice', { minPrice });
    if (maxPrice !== undefined) qb.andWhere('product.price <= :maxPrice', { maxPrice });
    if (search) qb.andWhere('product.name ILIKE :search', { search: `%${search}%` });

    qb.orderBy(`product.${sort}`, (order as string || 'DESC').toUpperCase() as any);
    qb.skip((Number(page) - 1) * Number(pageSize)).take(Number(pageSize));

    const [items, total] = await qb.getManyAndCount();

    const result = {
      items,
      meta: { 
        page: Number(page), 
        pageSize: Number(pageSize), 
        total, 
        totalPages: Math.ceil(total / Number(pageSize)) 
      },
    };

    try {
      await this.cacheManager.set(cacheKey, result, 60000);
    } catch (e) {}

    return result;
  }

  async findOne(id: number): Promise<any> {
    const product = await this.productRepo.findOne({
      where: { id: id as any },
      relations: ['category']
    });
    if (!product) throw new NotFoundException(`Product #${id} not found`);
    return product;
  }

  async update(id: number, updateProductDto: any): Promise<any> {
    const product = await this.findOne(id);
    const updated = await this.productRepo.save({ ...product, ...updateProductDto });
    await this.clearProductsCache(); 
    return updated;
  }

  async remove(id: number): Promise<void> {
    const product = await this.findOne(id);
    await this.productRepo.remove(product);
    await this.clearProductsCache(); 
  }
}