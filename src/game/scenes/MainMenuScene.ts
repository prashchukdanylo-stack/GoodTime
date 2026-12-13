import Phaser from "phaser";
import "../styles/authModal.css";
import "../styles/leaderboardModal.css";
import "../styles/inventoryModal.css";
import "../styles/toasts.css";
import { showToast } from "../ui/showToast";
import { storeSelectedCharacters } from "../api/characters";
import { loadProgress, resetProgress } from "../api/progress";
import { API_URL } from "../api/config";
import { fetchLevelLeaderboard } from "../api/leaderboard";
import { FALLBACK_LEVEL_IDS, type GameLevel } from "../api/levelIds";

export class MainMenuScene extends Phaser.Scene {
  cursorSprite!: Phaser.GameObjects.Image;
  usernameText!: Phaser.GameObjects.Text;
  constructor() {
    super({ key: "MainMenuScene" });
  }
  create() {
    const { width, height } = this.scale;
    const username = localStorage.getItem("playerUsername");

    this.add
      .image(0, 0, "menuBackground")
      .setOrigin(0, 0)
      .setDisplaySize(width, height);

    this.usernameText = this.add.text(
      100,
      100,
      username
        ? `Welcome, ${username}!`
        : "",
      {
        fontSize: "20px",
        color: "#000000",
        fontFamily: '"Press Start 2P"'
      },
    );

    this.add
      .sprite(width / 2 - 240, 60, "game_title")
      .setOrigin(0, 0)
      .setScale(8)
      .play("game_title_anim");

    const authButton = this.add
      .sprite(100, 200, "account_btn")
      .setOrigin(0.0)
      .setScale(4)
      .setInteractive();
    const startButton = this.add
      .sprite(width / 2, height / 2, "start", 0)
      .setOrigin(0.5)
      .setScale(4)
      .setInteractive();

    authButton.on("pointerdown", () => {
      authButton.setFrame(0);
      this.showAuthModal();
    });
    authButton.on("pointerover", () => {
      authButton.setFrame(1);
      this.game.events.emit("cursor:hover");
    });
    authButton.on("pointerout", () => {
      authButton.setFrame(0);
      this.game.events.emit("cursor:default");
    });

    startButton.on("pointerover", () => {
      startButton.setFrame(1);
      this.game.events.emit("cursor:hover");
    });
    startButton.on("pointerout", () => {
      startButton.setFrame(0);
      this.game.events.emit("cursor:default");
    });
    startButton.on("pointerdown", () => {
      if (!localStorage.getItem("playerUsername")) {
        showToast("Please, log in or register first", "error");
        return;
      }
      this.game.events.emit("cursor:default");

      localStorage.setItem("lastScene", "CharactersScene");
      this.scene.start("CharactersScene");
    });

    const leaderboardButton = this.add
      .sprite(
        100,
        authButton.y + authButton.displayHeight + 24,
        "leaderboard_btn"
      )
      .setOrigin(0, 0).setScale(2)
      .setInteractive();

    leaderboardButton.on("pointerover", () => {
      leaderboardButton.setFrame(1);
      this.game.events.emit("cursor:hover");
    });
    leaderboardButton.on("pointerout", () => {
      leaderboardButton.setFrame(0);
      this.game.events.emit("cursor:default");
    });
    leaderboardButton.on("pointerdown", () => {
      leaderboardButton.setFrame(0);
      this.game.events.emit("cursor:default");
      this.showLeaderboardModal();
    });



    const inventoryButton = this.add.sprite(width - 200, 200, "inventory_btn").setInteractive().setOrigin(0).setScale(2);
    inventoryButton.on("pointerover", () => {
      this.game.events.emit("cursor:hover");
      inventoryButton.setFrame(1);
    });
    inventoryButton.on("pointerout", () => {
      this.game.events.emit("cursor:default");
      inventoryButton.setFrame(0);
    });
    inventoryButton.on("pointerdown", () => {
      if (!localStorage.getItem("playerUsername") || !localStorage.getItem("playerId")) {
        showToast("Please, log in or register first", "error");
        return;
      }
      this.game.events.emit("cursor:default");
      inventoryButton.setFrame(0);
      void this.showInventoryModal();
    });




    const shopButton = this.add.sprite(width - 200, authButton.y + authButton.displayHeight + 24, "shop_btn").setInteractive().setOrigin(0).setScale(2);
    shopButton.on("pointerover", () => {
      this.game.events.emit("cursor:hover");
      shopButton.setFrame(1);
    });
    shopButton.on("pointerout", () => {
      this.game.events.emit("cursor:default");
      shopButton.setFrame(0);
    });
    shopButton.on("pointerdown", () => {
      if (!localStorage.getItem("playerUsername") || !localStorage.getItem("playerId")) {
        showToast("Please, log in or register first", "error");
        return;
      }
      this.game.events.emit("cursor:default");
      shopButton.setFrame(0);
      this.scene.start("ShopScene");
    });
  }


  private async showInventoryModal() {
    if (document.getElementById("inventory-backdrop")) return;

    const playerId = localStorage.getItem("playerId");
    if (!playerId) {
      showToast("Please, log in or register first", "error");
      return;
    }

    this.input.enabled = false;

    const backdrop = document.createElement("div");
    backdrop.id = "inventory-backdrop";

    const container = document.createElement("div");
    container.id = "inventory-container";

    container.innerHTML = `
      <div class="inventory-header">
        <h3>Inventory</h3>
      </div>
      <div class="inventory-content" id="inventory-content">
        <p class="inventory-status">Loading...</p>
      </div>
      <div class="inventory-actions">
        <button id="btn-inventory-close">Close</button>
      </div>
    `;

    backdrop.appendChild(container);
    document.body.appendChild(backdrop);


    const closeModal = () => {
      backdrop.remove();
      this.input.enabled = true;
    };

    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) closeModal();
    });
    document
      .getElementById("btn-inventory-close")
      ?.addEventListener("click", closeModal);

    const contentEl = document.getElementById("inventory-content");
    if (!contentEl) return;

    try {
      const res = await fetch(
        `${API_URL}/api/players/${encodeURIComponent(playerId)}/inventory`,
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const items = (await res.json()) as Array<{
        id: string;
        itemId: string;
        quantity: number;
        acquiredAt: string;
        itemName: string;
        itemDescription: string;
        levelId: number | null;
      }>;

      if (!backdrop.isConnected) return;

      if (items.length === 0) {
        contentEl.innerHTML = `<p class="inventory-status">Your inventory is empty.</p>`;
        return;
      }

      const grid = document.createElement("div");
      grid.className = "inventory-grid";

      for (const item of items) {
        const card = document.createElement("div");
        card.className = "inventory-item";

        const header = document.createElement("div");
        header.className = "inventory-item-header";

        const name = document.createElement("h4");
        name.className = "inventory-item-name";
        name.textContent = item.itemName;

        const qty = document.createElement("span");
        qty.className = "inventory-item-quantity";
        qty.textContent = `x${item.quantity}`;

        header.append(name, qty);

        const desc = document.createElement("p");
        desc.className = "inventory-item-description";
        desc.textContent = item.itemDescription;

        const footer = document.createElement("div");
        footer.className = "inventory-item-footer";

        const date = document.createElement("span");
        date.className = "inventory-item-date";
        const parsedDate = new Date(item.acquiredAt);
        date.textContent = Number.isNaN(parsedDate.getTime())
          ? ""
          : `Acquired ${parsedDate.toLocaleDateString()}`;

        footer.appendChild(date);
        card.append(header, desc, footer);
        grid.appendChild(card);
      }

      contentEl.replaceChildren(grid);
    } catch (error) {
      console.error("Failed to load inventory:", error);
      if (!backdrop.isConnected) return;
      contentEl.innerHTML = `<p class="inventory-status">Failed to load inventory.</p>`;
      showToast("Failed to load inventory", "error");
    }
  }

  private async showLeaderboardModal() {
    if (document.getElementById("leaderboard-backdrop")) return;

    this.input.enabled = false;

    const backdrop = document.createElement("div");
    backdrop.id = "leaderboard-backdrop";

    const container = document.createElement("div");
    container.id = "leaderboard-container";

    container.innerHTML = `
      <div class="leaderboard-header">
        <h3>Leaderboard</h3>
        <select id="leaderboard-level-select">
          <option value="">All Levels</option>
        </select>
      </div>
      <div class="leaderboard-table-wrap" id="leaderboard-table-wrap">
        <p class="leaderboard-status">Loading...</p>
      </div>
      <div class="leaderboard-actions">
        <button id="btn-leaderboard-close">Close</button>
      </div>
    `;

    backdrop.appendChild(container);
    document.body.appendChild(backdrop);

    const closeModal = () => {
      backdrop.remove();
      this.input.enabled = true;
    };

    document
      .getElementById("btn-leaderboard-close")
      ?.addEventListener("click", closeModal);

    const selectEl = document.getElementById(
      "leaderboard-level-select",
    ) as HTMLSelectElement | null;
    const tableWrapEl = document.getElementById("leaderboard-table-wrap");

    const loadLevelsIntoSelect = async () => {
      if (!selectEl) return;
      try {
        const res = await fetch(`${API_URL}/api/levels`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const levels: GameLevel[] = await res.json();
        for (const lvl of levels) {
          const opt = document.createElement("option");
          opt.value = String(lvl.id);
          opt.textContent = lvl.title;
          selectEl.appendChild(opt);
        }
      } catch {
        for (const [code, id] of Object.entries(FALLBACK_LEVEL_IDS)) {
          const opt = document.createElement("option");
          opt.value = String(id);
          opt.textContent = code.replace("Scene", "");
          selectEl.appendChild(opt);
        }
      }
    };

    const renderLeaderboard = async (levelId?: number) => {
      if (!tableWrapEl) return;
      tableWrapEl.innerHTML = `<p class="leaderboard-status">Loading...</p>`;
      try {
        const entries = await fetchLevelLeaderboard(levelId, 10);
        if (entries.length === 0) {
          tableWrapEl.innerHTML = `<p class="leaderboard-status">No completed runs yet.</p>`;
          return;
        }

        const table = document.createElement("table");
        table.className = "leaderboard-table";

        const thead = document.createElement("thead");
        const headerRow = document.createElement("tr");
        for (const label of ["#", "Player", "Level", "Wins", "Attempts", "Avg Rnd"]) {
          const th = document.createElement("th");
          th.textContent = label;
          headerRow.appendChild(th);
        }
        thead.appendChild(headerRow);
        table.appendChild(thead);

        const tbody = document.createElement("tbody");
        for (const entry of entries) {
          const tr = document.createElement("tr");
          const cells = [
            `#${entry.rankInLevel}`,
            entry.playerName,
            entry.levelTitle,
            String(entry.wins),
            String(entry.attempts),
            entry.avgRounds.toFixed(2),
          ];
          for (const value of cells) {
            const td = document.createElement("td");
            td.textContent = value;
            tr.appendChild(td);
          }
          tbody.appendChild(tr);
        }
        table.appendChild(tbody);
        tableWrapEl.replaceChildren(table);
      } catch (error) {
        console.error("Failed to load leaderboard:", error);
        tableWrapEl.innerHTML = `<p class="leaderboard-status">Failed to load leaderboard.</p>`;
        showToast("Failed to load leaderboard", "error");
      }
    };

    selectEl?.addEventListener("change", () => {
      const selected = selectEl.value ? Number(selectEl.value) : undefined;
      void renderLeaderboard(selected);
    });

    await loadLevelsIntoSelect();
    await renderLeaderboard(undefined);
  }
  private showAuthModal() {
    if (document.getElementById("auth-backdrop")) return;

    this.input.enabled = false;

    const backdrop = document.createElement("div");
    backdrop.id = "auth-backdrop";

    const container = document.createElement("div");
    container.id = "auth-form-container";

    container.innerHTML = `
      <h3>Login / Registration</h3>
      <div class="auth-field">
        <label>Username:</label>
        <input type="text" id="username-input" placeholder="only for registration" />
      </div>
      <div class="auth-field">
        <label>Email:</label>
        <input type="email" id="email-input" />
      </div>
      <div class="auth-field">
        <label>Password:</label>
        <input type="password" id="password_input" />
      </div>
      <div class="auth-actions">
        <button id="btn-login">Login</button>
        <button id="btn-register">Register</button>
        <button id="btn-close">Close</button>
      </div>
    `;

    backdrop.appendChild(container);
    document.body.appendChild(backdrop);

    const closeModal = () => {
      backdrop.remove();
      this.input.enabled = true;
    };

    
    document.getElementById("btn-login")?.addEventListener("click", async () => {
      const email = (document.getElementById("email-input") as HTMLInputElement).value;
      const password = (document.getElementById("password_input") as HTMLInputElement).value;

      try {
        const res = await fetch(`${API_URL}/api/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password}),
        });

        if (!res.ok) throw new Error("Email or password is not valid");
        const player = await res.json();

        localStorage.setItem("playerId", player.id);
        localStorage.setItem("playerUsername", player.username);

        this?.usernameText?.setText(`Welcome, ${player.username}!`);
        resetProgress(this.registry);
        await loadProgress(this.registry, true);
        storeSelectedCharacters(player.selectedCharacters);

        showToast(`Welcome back, ${player.username}!`);
        closeModal();
      } catch (e) {
        showToast("Error: check email and password for validity", "error");
        console.error(e);
      }
    });

    document.getElementById("btn-register")?.addEventListener("click", async () => {
      const username = (document.getElementById("username-input") as HTMLInputElement).value;
      const email = (document.getElementById("email-input") as HTMLInputElement).value;
      const password = (document.getElementById("password_input") as HTMLInputElement).value;

      try {
        const res = await fetch(`${API_URL}/api/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, username }),
        });
        if (!res.ok) throw new Error("Registration error");

        const player = await res.json();

        localStorage.setItem("playerId", player.id);
        localStorage.setItem("playerUsername", player.username);
        showToast(`Welcome, ${player.username}!`);
        closeModal();
      } catch (e) {
        showToast("Registration error", "error");
        console.error(e);
      }
    });

    document.getElementById("btn-close")?.addEventListener("click", closeModal);
  }
}
