import { API_URL } from "./config";

export interface InventoryItemDto {
  id: string;
  playerId: string;
  itemId: string;
  quantity: number;
  acquiredAt: string;
  itemName: string;
  itemDescription: string;
  levelId: number | null;
}

export interface UseItemResponse {
  success: boolean;
  remainingQuantity: number;
  action: "decremented" | "consumed_and_removed";
}

export async function fetchPlayerInventory(
  playerId: string,
): Promise<InventoryItemDto[]> {
  const res = await fetch(
    `${API_URL}/api/players/${encodeURIComponent(playerId)}/inventory`,
  );
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.json();
}

export async function useInventoryItem(
  playerId: string,
  itemId: string,
  quantity = 1,
): Promise<UseItemResponse> {
  const res = await fetch(
    `${API_URL}/api/players/${encodeURIComponent(playerId)}/inventory/use/${encodeURIComponent(itemId)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity }),
    },
  );

  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) message = data.error;
    } catch {
      // ignore non-JSON body
    }
    throw new Error(message);
  }

  return res.json();
}
