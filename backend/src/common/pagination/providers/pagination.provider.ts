import { Injectable } from '@nestjs/common';
import {
  FindOptionsOrder,
  FindOptionsRelationByString,
  FindOptionsRelations,
  FindOptionsWhere,
  ObjectLiteral,
  Repository,
  SelectQueryBuilder,
} from 'typeorm';
import {
  DEFAULT_PAGE_SIZE,
  PaginationQueryDto,
} from '../dtos/pagination-query.dto';
import { Paginated } from '../interfaces/paginated.interface';

/**
 * Pages a table in the database: the rows are sorted, cut and counted by SQL,
 * never in memory. Always pass an order that ends on a unique column, so
 * pages never repeat or skip a row.
 */
@Injectable()
export class PaginationProvider {
  async paginateQuery<T extends ObjectLiteral>(
    paginationQuery: PaginationQueryDto,
    repository: Repository<T>,
    whereCondition?: FindOptionsWhere<T>[] | FindOptionsWhere<T>,
    relations?: FindOptionsRelations<T> | FindOptionsRelationByString,
    order?: FindOptionsOrder<T>,
  ): Promise<Paginated<T>> {
    const { page, limit } = pageOf(paginationQuery);
    const [results, totalItems] = await repository.findAndCount({
      where: whereCondition,
      relations,
      order,
      skip: (page - 1) * limit,
      take: limit,
    });
    return toPaginated(results, totalItems, page, limit);
  }

  async paginateQueryBuilder<T extends ObjectLiteral>(
    queryBuilder: SelectQueryBuilder<T>,
    paginationQuery: PaginationQueryDto,
  ): Promise<Paginated<T>> {
    const { page, limit } = pageOf(paginationQuery);
    const [results, totalItems] = await queryBuilder
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    return toPaginated(results, totalItems, page, limit);
  }
}

function pageOf(query: PaginationQueryDto): { page: number; limit: number } {
  return { page: query.page || 1, limit: query.limit || DEFAULT_PAGE_SIZE };
}

function toPaginated<T>(
  data: T[],
  totalItems: number,
  currentPage: number,
  itemsPerPage: number,
): Paginated<T> {
  return {
    data,
    meta: {
      itemsPerPage,
      totalItems,
      currentPage,
      totalPages: Math.ceil(totalItems / itemsPerPage),
    },
  };
}
