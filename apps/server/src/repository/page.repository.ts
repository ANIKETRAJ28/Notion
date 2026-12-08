import type { PoolClient } from 'pg';

import type { ICreatePage, IPage, IUpdatePage } from '../schema/page.schema.js';

export class PageRepository {
  async createPage(client: PoolClient, data: ICreatePage): Promise<IPage> {
    const query = `
      INSERT INTO pages (
        workspace_id,
        parent_page_id,
        created_by,
        title,
        icon,
        cover_url
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *;
    `;

    const values = [
      data.workspace_id,
      data.parent_page_id ?? null,
      data.created_by,
      data.title,
      data.icon ?? null,
      data.cover_url ?? null,
    ];

    const result = await client.query(query, values);
    const page: IPage = result.rows[0];

    return page;
  }

  async getPageById(client: PoolClient, pageId: string): Promise<IPage | null> {
    const query = `
      SELECT *
      FROM pages
      WHERE id = $1;
    `;

    const result = await client.query(query, [pageId]);
    const page: IPage | null = result.rows[0] ?? null;

    return page;
  }

  async getWorkspacePages(client: PoolClient, workspaceId: string): Promise<IPage[]> {
    const query = `
      SELECT *
      FROM pages
      WHERE workspace_id = $1
      ORDER BY created_at ASC;
    `;

    const result = await client.query(query, [workspaceId]);
    const pages: IPage[] = result.rows;

    return pages;
  }

  async getWorkspacePagesWithParentPageId(
    client: PoolClient,
    workspaceId: string,
    parentPageId: string | null,
  ): Promise<IPage[]> {
    const query = `
      SELECT *
      FROM pages
      WHERE workspace_id = $1
        AND parent_page_id IS NOT DISTINCT FROM $2
      ORDER BY created_at ASC;
    `;

    const result = await client.query(query, [workspaceId, parentPageId]);

    const pages: IPage[] = result.rows;

    return pages;
  }

  async updatePage(client: PoolClient, pageId: string, data: IUpdatePage): Promise<IPage | null> {
    const updates: string[] = [];
    const values: (string | null)[] = [];

    if (data.title !== undefined) {
      values.push(data.title);
      updates.push(`title = $${values.length}`);
    }

    if (data.icon !== undefined) {
      values.push(data.icon);
      updates.push(`icon = $${values.length}`);
    }

    if (data.cover_url !== undefined) {
      values.push(data.cover_url);
      updates.push(`cover_url = $${values.length}`);
    }

    if (data.parent_page_id !== undefined) {
      values.push(data.parent_page_id);
      updates.push(`parent_page_id = $${values.length}`);
    }

    if (updates.length === 0) {
      return this.getPageById(client, pageId);
    }

    updates.push('updated_at = NOW()');
    values.push(pageId);

    const query = `
      UPDATE pages
      SET ${updates.join(', ')}
      WHERE id = $${values.length}
      RETURNING *;
    `;

    const result = await client.query(query, values);
    const page: IPage | null = result.rows[0] ?? null;

    return page;
  }

  async deletePage(client: PoolClient, pageId: string): Promise<boolean> {
    const query = `
      DELETE FROM pages
      WHERE id = $1;
    `;

    const result = await client.query(query, [pageId]);

    return result.rowCount === 1;
  }

  async hasChildPagesForPage(client: PoolClient, pageId: string): Promise<boolean> {
    const query = `
      SELECT EXISTS (
        SELECT 1
        FROM pages
        WHERE parent_page_id = $1
      ) AS has_children;
    `;

    const result = await client.query(query, [pageId]);

    return result.rows[0].has_children;
  }

  // Retrieves the current persisted document version.
  async getDocumentVersion(client: PoolClient, pageId: string): Promise<string | null> {
    const query = `
      SELECT document_version
      FROM pages
      WHERE id = $1;
    `;

    const result = await client.query(query, [pageId]);

    return result.rows[0]?.document_version ?? null;
  }

  // Acquires an exclusive row lock until the transaction ends.
  // Must be called inside a database transaction.
  async lockPageDocument(client: PoolClient, pageId: string): Promise<string | null> {
    const query = `
      SELECT document_version
      FROM pages
      WHERE id = $1
      FOR UPDATE;
    `;

    const result = await client.query(query, [pageId]);

    return result.rows[0]?.document_version ?? null;
  }

  // Increments the version after successful document changes.
  async incrementDocumentVersion(client: PoolClient, pageId: string): Promise<string | null> {
    const query = `
      UPDATE pages
      SET
        document_version = document_version + 1,
        updated_at = NOW()
      WHERE id = $1
      RETURNING document_version;
    `;

    const result = await client.query(query, [pageId]);

    return result.rows[0]?.document_version ?? null;
  }
}
