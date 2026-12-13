import Phaser from "phaser";
import {
  fetchPlayerInventory,
  useInventoryItem,
  type InventoryItemDto,
} from "../api/inventory";
import { showToast } from "../ui/showToast";

interface ShopSkin {
  name: string;
  price: number;
  itemToPay: string;
  key: string;
}

interface SkinRowUi {
  skin: ShopSkin;
  statusText: Phaser.GameObjects.Text;
  actionButton: Phaser.GameObjects.Text;
}

const SHOP_SKINS: ShopSkin[] = [
  { name: "Skin 1", price: 1, itemToPay: "Prater Baseball Cap", key: "skin1" },
  { name: "Skin 2", price: 2, itemToPay: "Golden Paintbrush", key: "skin2" },
  { name: "Skin 3", price: 3, itemToPay: "Imperial Rose", key: "skin3" },
];

export class ShopScene extends Phaser.Scene {
  private playerId = "";
  private inventoryByName = new Map<string, InventoryItemDto>();
  private rows: SkinRowUi[] = [];
  private isBuying = false;
  private isLoaded = false;

  constructor() {
    super({ key: "ShopScene" });
  }

  create() {
    const { width, height } = this.scale;
    this.rows = [];
    this.inventoryByName.clear();
    this.isBuying = false;
    this.isLoaded = false;

    const playerId = localStorage.getItem("playerId");
    if (!playerId) {
      showToast("Please, log in or register first", "error");
      this.scene.start("MainMenuScene");
      return;
    }
    this.playerId = playerId;

    this.add
      .image(0, 0, "menuBackground")
      .setOrigin(0, 0)
      .setDisplaySize(width, height);

    this.add
      .rectangle(width / 2, height / 2, Math.min(760, width - 64), 460, 0x000000, 0.8)
      .setStrokeStyle(3, 0xf1c40f);

    this.add
      .text(width / 2, height / 2 - 185, "Souvenir Shop", {
        fontSize: "24px",
        color: "#f1c40f",
        fontFamily: '"Press Start 2P"',
      })
      .setOrigin(0.5);

    const backButton = this.add
      .text(width / 2 - 330, height / 2 - 195, "< Back", {
        fontSize: "14px",
        color: "#ffffff",
        backgroundColor: "#333333",
        padding: { x: 10, y: 6 },
        fontFamily: '"Press Start 2P"',
      })
      .setOrigin(0, 0)
      .setInteractive();

    backButton.on("pointerover", () => {
      this.game.events.emit("cursor:hover");
      backButton.setStyle({ backgroundColor: "#555555" });
    });
    backButton.on("pointerout", () => {
      this.game.events.emit("cursor:default");
      backButton.setStyle({ backgroundColor: "#333333" });
    });
    backButton.on("pointerdown", () => {
      this.game.events.emit("cursor:default");
      this.scene.start("MainMenuScene");
    });

    this.input.keyboard?.once("keydown-ESC", () => {
      this.game.events.emit("cursor:default");
      this.scene.start("MainMenuScene");
    });

    const startY = height / 2 - 90;

    SHOP_SKINS.forEach((skin, index) => {
      const yPosition = startY + index * 110;

      this.add
        .text(
          width / 2 - 320,
          yPosition - 14,
          `${skin.name} - ${skin.price}x ${skin.itemToPay}`,
          {
            fontSize: "14px",
            color: "#ffffff",
            fontFamily: '"Press Start 2P"',
          },
        )
        .setOrigin(0, 0.5);

      const statusText = this.add
        .text(width / 2 - 320, yPosition + 16, "Loading inventory...", {
          fontSize: "11px",
          color: "#cccccc",
          fontFamily: '"Press Start 2P"',
        })
        .setOrigin(0, 0.5);

      const actionButton = this.add
        .text(width / 2 + 250, yPosition, "...", {
          fontSize: "14px",
          color: "#ffffff",
          backgroundColor: "#444444",
          padding: { x: 14, y: 10 },
          fontFamily: '"Press Start 2P"',
        })
        .setOrigin(0.5)
        .setInteractive();

      actionButton.on("pointerover", () => {
        this.game.events.emit("cursor:hover");
      });
      actionButton.on("pointerout", () => {
        this.game.events.emit("cursor:default");
      });
      actionButton.on("pointerdown", () => {
        void this.handleSkinAction(skin);
      });

      this.rows.push({ skin, statusText, actionButton });
    });

    void this.loadInventory();
  }

  private async loadInventory() {
    try {
      const items = await fetchPlayerInventory(this.playerId);
      if (!this.scene.isActive()) return;

      this.inventoryByName.clear();
      for (const item of items) {
        this.inventoryByName.set(item.itemName, item);
      }
      this.isLoaded = true;
      this.refreshRows();
    } catch (error) {
      console.error("Failed to load inventory in ShopScene:", error);
      if (!this.scene.isActive()) return;
      showToast("Failed to load inventory", "error");
      for (const row of this.rows) {
        row.statusText.setText("Failed to load inventory");
        row.actionButton.setText("Error");
      }
    }
  }

  private getUnlockedSkins(): Set<string> {
    try {
      const raw = localStorage.getItem(`unlockedSkins:${this.playerId}`);
      const arr = raw ? (JSON.parse(raw) as string[]) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch {
      return new Set();
    }
  }

  private saveUnlockedSkins(unlocked: Set<string>) {
    localStorage.setItem(
      `unlockedSkins:${this.playerId}`,
      JSON.stringify(Array.from(unlocked)),
    );
  }

  private getEquippedSkin(): string | null {
    return localStorage.getItem(`equippedSkin:${this.playerId}`);
  }

  private setEquippedSkin(key: string) {
    localStorage.setItem(`equippedSkin:${this.playerId}`, key);
  }

  private refreshRows() {
    const unlocked = this.getUnlockedSkins();
    const equipped = this.getEquippedSkin();

    for (const { skin, statusText, actionButton } of this.rows) {
      const ownedItem = this.inventoryByName.get(skin.itemToPay);
      const ownedQty = ownedItem?.quantity ?? 0;

      if (equipped === skin.key) {
        statusText.setText("Unlocked & Equipped").setColor("#f1c40f");
        actionButton
          .setText("Equipped")
          .setStyle({ backgroundColor: "#555555", color: "#cccccc" });
        continue;
      }

      if (unlocked.has(skin.key)) {
        statusText.setText("Unlocked").setColor("#2ecc71");
        actionButton
          .setText("Equip")
          .setStyle({ backgroundColor: "#2980b9", color: "#ffffff" });
        continue;
      }

      const canAfford = this.isLoaded && ownedQty >= skin.price;
      statusText
        .setText(`You have: ${ownedQty} / ${skin.price}`)
        .setColor(canAfford ? "#2ecc71" : "#e74c3c");

      actionButton.setText("Buy").setStyle({
        backgroundColor: canAfford ? "#27ae60" : "#444444",
        color: canAfford ? "#ffffff" : "#888888",
      });
    }
  }

  private async handleSkinAction(skin: ShopSkin) {
    if (!this.isLoaded || this.isBuying) return;

    const unlocked = this.getUnlockedSkins();
    const equipped = this.getEquippedSkin();

    if (equipped === skin.key) return;

    if (unlocked.has(skin.key)) {
      this.setEquippedSkin(skin.key);
      this.refreshRows();
      showToast(`Equipped ${skin.name}`, "success");
      return;
    }

    await this.buySkin(skin);
  }

  private async buySkin(skin: ShopSkin) {
    const ownedItem = this.inventoryByName.get(skin.itemToPay);
    if (!ownedItem || ownedItem.quantity < skin.price) {
      showToast(
        `Need ${skin.price}x ${skin.itemToPay} to buy ${skin.name}`,
        "error",
      );
      return;
    }

    this.isBuying = true;
    const row = this.rows.find((r) => r.skin.key === skin.key);
    row?.actionButton.setText("...");

    try {
      const result = await useInventoryItem(
        this.playerId,
        ownedItem.itemId,
        skin.price,
      );
      if (!this.scene.isActive()) return;

      if (result.remainingQuantity > 0) {
        ownedItem.quantity = result.remainingQuantity;
      } else {
        this.inventoryByName.delete(skin.itemToPay);
      }

      const unlocked = this.getUnlockedSkins();
      unlocked.add(skin.key);
      this.saveUnlockedSkins(unlocked);
      this.setEquippedSkin(skin.key);

      this.refreshRows();
      showToast(`Purchased and equipped ${skin.name}!`, "success");
    } catch (error) {
      console.error("Failed to buy skin:", error);
      if (!this.scene.isActive()) return;
      this.refreshRows();
      showToast(
        error instanceof Error ? error.message : "Purchase failed",
        "error",
      );
    } finally {
      this.isBuying = false;
    }
  }
}
