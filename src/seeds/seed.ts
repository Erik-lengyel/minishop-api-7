import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { DataSource } from 'typeorm';
import { Category } from '../products/category.entity';
import { Product } from '../products/product.entity';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const dataSource = app.get(DataSource);

  const categoryRepo = dataSource.getRepository(Category);
  const productRepo = dataSource.getRepository(Product);

  console.log('Очищення бази даних...');
  
  // Спочатку видаляємо продукти, потім категорії (щоб уникнути помилок зовнішніх ключів)
  const existingProducts = await productRepo.find();
  await productRepo.remove(existingProducts);

  const existingCategories = await categoryRepo.find();
  await categoryRepo.remove(existingCategories);

  console.log('Створення категорій...');
  const electronics = categoryRepo.create({ name: 'Electronics' });
  const clothing = categoryRepo.create({ name: 'Clothing' });
  await categoryRepo.save([electronics, clothing]);

  console.log('Створення продуктів...');
  const products = productRepo.create([
    { name: 'MacBook Pro', price: 2000, category: electronics },
    { name: 'iPhone 15', price: 1000, category: electronics },
    { name: 'T-Shirt', price: 20, category: clothing },
  ]);
  await productRepo.save(products);

  console.log('Базу даних успішно заповнено!');
  await app.close();
}

bootstrap();