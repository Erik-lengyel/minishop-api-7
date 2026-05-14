import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Product } from './product.entity';

@Entity('categories')
export class Category {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  name!: string;

  // Зв'язок: Одна категорія має багато продуктів
  @OneToMany(() => Product, (product) => product.category)
  products!: Product[];
}