import type { DbTransaction } from "../types";
 
export const itemRepository = {
  findByLevelId(tx: DbTransaction, levelId: number) {
    return tx.orm.public.Item.first({ levelId });
  },
};
 