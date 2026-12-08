import type { PoolClient } from 'pg';

import type { IBlock, ICreateBlock, IPersistBlock, IUpdateBlock } from '../schema/block.schema.js';

export class BlockRepository {
  async createBlock(client: PoolClient, data: ICreateBlock, position: string): Promise<IBlock> {
    const query = `
      INSERT INTO blocks (
        page_id,
        parent_block_id,
        type,
        content,
        position
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *;
    `;

    const values = [data.page_id, data.parent_block_id ?? null, data.type, data.content, position];

    const result = await client.query(query, values);
    const block: IBlock = result.rows[0];

    return block;
  }

  async getBlockById(client: PoolClient, blockId: string): Promise<IBlock | null> {
    const query = `
      SELECT *
      FROM blocks
      WHERE id = $1;
    `;

    const values = [blockId];
    const result = await client.query(query, values);
    const block: IBlock | null = result.rows[0] ?? null;

    return block;
  }

  async getBlocksByPage(client: PoolClient, pageId: string): Promise<IBlock[]> {
    const query = `
      SELECT *
      FROM blocks
      WHERE page_id = $1
      ORDER BY position ASC, created_at ASC, id ASC;
    `;

    const values = [pageId];
    const result = await client.query(query, values);
    const blocks: IBlock[] = result.rows;

    return blocks;
  }

  async getChildBlocks(client: PoolClient, pageId: string, parentBlockId: string | null): Promise<IBlock[]> {
    const query = `
      SELECT *
      FROM blocks
      WHERE page_id = $1
        AND parent_block_id IS NOT DISTINCT FROM $2
      ORDER BY position ASC, created_at ASC, id ASC;
    `;

    const values = [pageId, parentBlockId];
    const result = await client.query(query, values);
    const blocks: IBlock[] = result.rows;

    return blocks;
  }

  async updateBlock(client: PoolClient, blockId: string, data: IUpdateBlock): Promise<IBlock | null> {
    const fields: string[] = [];
    const values: unknown[] = [];

    const allowedFields: (keyof IUpdateBlock)[] = ['parent_block_id', 'type', 'content', 'position'];

    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        values.push(data[field]);
        fields.push(`${field} = $${values.length}`);
      }
    }

    if (fields.length === 0) {
      return this.getBlockById(client, blockId);
    }

    values.push(blockId);

    const query = `
      UPDATE blocks
      SET ${fields.join(', ')},
          updated_at = NOW()
      WHERE id = $${values.length}
      RETURNING *;
    `;

    const result = await client.query(query, values);
    const block: IBlock | null = result.rows[0] ?? null;

    return block;
  }

  async deleteBlock(client: PoolClient, blockId: string): Promise<boolean> {
    const query = `
      DELETE FROM blocks
      WHERE id = $1;
    `;

    const values = [blockId];
    const result = await client.query(query, values);

    return result.rowCount === 1;
  }

  async getNextPosition(client: PoolClient, pageId: string, parentBlockId: string | null): Promise<string> {
    const query = `
      SELECT COALESCE(MAX(position) + 1000, 1000)::TEXT
        AS position
      FROM blocks
      WHERE page_id = $1
        AND parent_block_id IS NOT DISTINCT FROM $2;
    `;

    const values = [pageId, parentBlockId];
    const result = await client.query(query, values);
    const position: string = result.rows[0].position;

    return position;
  }

  async getNextSibling(client: PoolClient, block: IBlock): Promise<IBlock | null> {
    const query = `
      SELECT *
      FROM blocks
      WHERE page_id = $1
        AND parent_block_id IS NOT DISTINCT FROM $2
        AND position > $3
      ORDER BY position ASC, created_at ASC, id ASC
      LIMIT 1;
    `;

    const values = [block.page_id, block.parent_block_id, block.position];
    const result = await client.query(query, values);
    const siblingBlock: IBlock | null = result.rows[0] ?? null;

    return siblingBlock;
  }

  // Retrieves blocks by their IDs across all pages.
  // Used to validate ownership of incoming block IDs.
  async getBlocksByIds(client: PoolClient, blockIds: string[]): Promise<IBlock[]> {
    if (blockIds.length === 0) {
      return [];
    }

    const query = `
      SELECT *
      FROM blocks
      WHERE id = ANY($1::UUID[]);
    `;

    const values = [blockIds];
    const result = await client.query(query, values);
    const blocks: IBlock[] = result.rows;

    return blocks;
  }

  // Inserts multiple blocks using frontend-generated UUIDs.
  async createBlocks(client: PoolClient, pageId: string, blocks: IPersistBlock[]): Promise<IBlock[]> {
    if (blocks.length === 0) {
      return [];
    }

    const query = `
      INSERT INTO blocks (
        id,
        page_id,
        parent_block_id,
        type,
        content,
        position
      )
      SELECT
        input.id,
        $1::UUID,
        input.parent_block_id,
        input.type,
        input.content,
        input.position
      FROM jsonb_to_recordset($2::JSONB) AS input (
        id UUID,
        parent_block_id UUID,
        type block_type,
        content JSONB,
        position NUMERIC
      )
      RETURNING *;
    `;

    const values = [pageId, JSON.stringify(blocks)];
    const result = await client.query(query, values);
    const createdBlocks: IBlock[] = result.rows;

    return createdBlocks;
  }

  // Updates existing blocks belonging to the specified page.
  // Unchanged blocks are skipped to avoid unnecessary writes.
  async updateBlocks(client: PoolClient, pageId: string, blocks: IPersistBlock[]): Promise<IBlock[]> {
    if (blocks.length === 0) {
      return [];
    }

    const query = `
      UPDATE blocks AS b
      SET
        parent_block_id = input.parent_block_id,
        type = input.type,
        content = input.content,
        position = input.position,
        updated_at = NOW()
      FROM jsonb_to_recordset($2::JSONB) AS input (
        id UUID,
        parent_block_id UUID,
        type block_type,
        content JSONB,
        position NUMERIC
      )
      WHERE b.id = input.id
        AND b.page_id = $1
        AND (
          b.parent_block_id IS DISTINCT FROM input.parent_block_id
          OR b.type IS DISTINCT FROM input.type
          OR b.content IS DISTINCT FROM input.content
          OR b.position IS DISTINCT FROM input.position
        )
      RETURNING b.*;
    `;

    const values = [pageId, JSON.stringify(blocks)];
    const result = await client.query(query, values);
    const updatedBlocks: IBlock[] = result.rows;

    return updatedBlocks;
  }

  // Deletes multiple blocks belonging to the specified page.
  // Surviving children must be reparented before calling this.
  async deleteBlocks(client: PoolClient, pageId: string, blockIds: string[]): Promise<number> {
    if (blockIds.length === 0) {
      return 0;
    }

    const query = `
      DELETE FROM blocks
      WHERE page_id = $1
        AND id = ANY($2::UUID[]);
    `;

    const values = [pageId, blockIds];
    const result = await client.query(query, values);
    return result.rowCount ?? 0;
  }
}
