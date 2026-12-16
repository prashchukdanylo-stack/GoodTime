#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/1ee7c1d0c65c077f8fa232d907c6210528ef77a0f80ecc82e2f561157768b098/contract';
import endContract from '../../snapshots/1ee7c1d0c65c077f8fa232d907c6210528ef77a0f80ecc82e2f561157768b098/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/ebfc90e3be3226a0da7ad14109aaf1343b46e367cc5409e872dd1f8a0635b643/contract';
import startContract from '../../snapshots/ebfc90e3be3226a0da7ad14109aaf1343b46e367cc5409e872dd1f8a0635b643/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.alterColumnType({
        schema: 'public',
        table: 'character',
        column: 'description',
        type: 'character varying(255)',
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'character',
        column: 'name',
        type: 'character varying(100)',
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'item',
        column: 'description',
        type: 'character varying(255)',
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'item',
        column: 'name',
        type: 'character varying(100)',
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'level',
        column: 'code',
        type: 'character varying(100)',
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'level',
        column: 'district',
        type: 'character varying(255)',
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'level',
        column: 'title',
        type: 'character varying(255)',
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'player',
        column: 'email',
        type: 'character varying(100)',
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'player',
        column: 'password',
        type: 'character varying(67)',
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'player',
        column: 'username',
        type: 'character varying(100)',
      }),
      this.setNotNull({ schema: 'public', table: 'player', column: 'username' }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
