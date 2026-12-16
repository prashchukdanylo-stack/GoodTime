#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/1ee7c1d0c65c077f8fa232d907c6210528ef77a0f80ecc82e2f561157768b098/contract';
import endContract from '../../snapshots/1ee7c1d0c65c077f8fa232d907c6210528ef77a0f80ecc82e2f561157768b098/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/7c01459099293e6ce40d95d03955a6bb7d08b46387a75d65da3285703fffafed/contract';
import startContract from '../../snapshots/7c01459099293e6ce40d95d03955a6bb7d08b46387a75d65da3285703fffafed/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [this.setNotNull({ schema: 'public', table: 'player', column: 'username' })];
  }
}

MigrationCLI.run(import.meta.url, M);
