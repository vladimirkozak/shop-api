import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ListProductsDto } from './dto/list-products.dto.js';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll({ ids, search, category }: ListProductsDto) {
    let categoryIds: number[] | undefined;

    if (category) {
      const all = await this.prisma.category.findMany({
        select: { id: true, parentId: true, slug: true },
      });
      const root = all.find((c) => c.slug === category);
      if (!root) return []; // неизвестный slug: пусто, а не весь каталог

      // выбранная категория + все потомки
      categoryIds = [root.id];
      for (const id of categoryIds) {
        for (const c of all) {
          if (c.parentId === id) categoryIds.push(c.id);
        }
      }
    }

    return this.prisma.product.findMany({
      where: {
        ...(ids && { id: { in: ids } }),
        ...(search && {
          name: { contains: search, mode: 'insensitive' as const },
        }),
        ...(categoryIds && { categoryId: { in: categoryIds } }),
      },
    });
  }

  async findOne(id: number) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException();
    return product;
  }
}
