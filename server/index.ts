import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { cors } from "hono/cors";
import pg from "pg";

const { Pool } = pg;

const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL || "postgresql://tonertrack:tonertrack@db:5432/tonertrack",
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

// Run migrations
pool.query(`ALTER TABLE toners ADD COLUMN IF NOT EXISTS part_number TEXT`).catch(() => {});

const app = new Hono();

app.use("/*", cors());

// ---------- Server-side Search ----------

app.get("/api/search", async (c) => {
  const q = c.req.query("q")?.trim();
  if (!q || q.length < 2) return c.json({ devices: [], toner: [] });

  const pattern = `%${q}%`;
  const [devices, toner] = await Promise.all([
    pool.query(
      `SELECT id, name, model, manufacturer, ip_address as "ipAddress",
              serial_number as "serialNumber", asset_number as "assetNumber",
              is_color as "isColor", is_active as "isActive", building, room
       FROM copiers
       WHERE name ILIKE $1 OR model ILIKE $1 OR manufacturer ILIKE $1
             OR ip_address ILIKE $1 OR serial_number ILIKE $1
             OR asset_number ILIKE $1 OR building ILIKE $1 OR room ILIKE $1
       ORDER BY display_order, name LIMIT 20`,
      [pattern]
    ),
    pool.query(
      `SELECT id, color, model_compatibility as "modelCompatibility",
              quantity, part_number as "partNumber", barcode, barcode2
       FROM toner_inventory
       WHERE color ILIKE $1 OR model_compatibility ILIKE $1
             OR part_number ILIKE $1 OR barcode ILIKE $1 OR barcode2 ILIKE $1
       ORDER BY model_compatibility, color LIMIT 20`,
      [pattern]
    ),
  ]);

  return c.json({ devices: devices.rows, toner: toner.rows });
});

// ---------- Auth ----------

app.post("/api/auth/verify", async (c) => {
  const { password } = await c.req.json();
  const correctPassword = process.env.APP_PASSWORD;
  
  if (password === correctPassword) {
    return c.json({ success: true });
  }
  return c.json({ error: "Invalid password" }, 401);
});

// ---------- Device Log Helper ----------

async function logDeviceEvent(action: string, deviceName: string, model: string, details?: string) {
  try {
    await pool.query(
      `INSERT INTO device_log (action, device_name, model, details) VALUES ($1, $2, $3, $4)`,
      [action, deviceName, model, details || null]
    );
  } catch (e) { console.error("Device log error:", e); }
}

// ---------- Copiers ----------

app.get("/api/copiers", async (c) => {
  try {
    const [copiers, toners, openWOs] = await Promise.all([
      pool.query(
        `SELECT id, name, model, is_color as "isColor", ip_address as "ipAddress", serial_number as "serialNumber", manufacturer, asset_number as "assetNumber", is_active as "isActive", notes, building, room, admin_user as "adminUser", admin_pass as "adminPass" FROM copiers ORDER BY display_order, name`
      ),
      pool.query(
        `SELECT copier_id, color, level, name, part_number as "partNumber" FROM toners ORDER BY copier_id`
      ),
      pool.query(
        `SELECT copier_id, COUNT(*)::int as count FROM work_orders WHERE status = 'open' GROUP BY copier_id`
      ),
    ]);

    const tonerMap = new Map<number, any[]>();
    for (const t of toners.rows) {
      if (!tonerMap.has(t.copier_id)) tonerMap.set(t.copier_id, []);
      tonerMap.get(t.copier_id)!.push({ color: t.color, level: t.level, name: t.name, partNumber: t.partNumber });
    }

    const woMap = new Map<number, number>();
    for (const w of openWOs.rows) { woMap.set(w.copier_id, w.count); }

    const copiersWithToners = copiers.rows.map((copier) => ({
      ...copier,
      isColor: Boolean(copier.isColor),
      toners: tonerMap.get(copier.id) || [],
      openWorkOrders: woMap.get(copier.id) || 0,
    }));

    return c.json(copiersWithToners);
  } catch (error) {
    console.error("Error fetching copiers:", error);
    return c.json({ error: "Failed to fetch copiers" }, 500);
  }
});

// ---------- Settings (must be before /api/copiers/:id) ----------

app.get("/api/copiers/settings/order", async (c) => {
  try {
    const result = await pool.query(
      `SELECT id, name, model, display_order as "displayOrder" FROM copiers ORDER BY display_order, name`
    );
    return c.json(result.rows);
  } catch (error) {
    console.error("Error fetching copier order:", error);
    return c.json({ error: "Failed to fetch copier order" }, 500);
  }
});

app.post("/api/copiers/settings/order", async (c) => {
  try {
    const { copiers } = await c.req.json();
    if (!copiers.length) return c.json({ success: true });
    const cases = copiers.map((cp: any, i: number) => `WHEN ${parseInt(cp.id)} THEN ${i}`).join(" ");
    const ids = copiers.map((cp: any) => parseInt(cp.id)).join(",");
    await pool.query(
      `UPDATE copiers SET display_order = CASE id ${cases} END, updated_at = NOW() WHERE id IN (${ids})`
    );
    return c.json({ success: true });
  } catch (error) {
    console.error("Error updating copier order:", error);
    return c.json({ error: "Failed to update copier order" }, 500);
  }
});

// ---------- Copier by ID ----------

app.get("/api/copiers/:id", async (c) => {
  try {
    const id = parseInt(c.req.param("id"));
    const copier = await pool.query(
      `SELECT id, name, model, is_color as "isColor", ip_address as "ipAddress", serial_number as "serialNumber", manufacturer, asset_number as "assetNumber", is_active as "isActive", notes, building, room, admin_user as "adminUser", admin_pass as "adminPass" FROM copiers WHERE id = $1`,
      [id]
    );
    if (copier.rows.length === 0) return c.json({ error: "Copier not found" }, 404);

    const toners = await pool.query(
      `SELECT color, level, name FROM toners WHERE copier_id = $1`,
      [id]
    );

    return c.json({
      ...copier.rows[0],
      isColor: Boolean(copier.rows[0].isColor),
      toners: toners.rows,
    });
  } catch (error) {
    console.error("Error fetching copier:", error);
    return c.json({ error: "Failed to fetch copier" }, 500);
  }
});

app.post("/api/copiers", async (c) => {
  try {
    const { name, model, isColor, ipAddress, serialNumber, manufacturer, assetNumber, isActive, notes, building, room, adminUser, adminPass } = await c.req.json();
    if (!name || !model) return c.json({ error: "Name and model are required" }, 400);

    const result = await pool.query(
      `INSERT INTO copiers (name, model, is_color, ip_address, serial_number, manufacturer, asset_number, is_active, notes, building, room, admin_user, admin_pass) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING id`,
      [name, model, isColor ? true : false, ipAddress || null, serialNumber || null, manufacturer || null, assetNumber || null, isActive !== false, notes || null, building || null, room || null, adminUser || null, adminPass || null]
    );
    await logDeviceEvent("added", name, model, `${isColor ? "Color" : "B&W"}${ipAddress ? `, IP: ${ipAddress}` : ""}`);
    return c.json({ success: true, id: result.rows[0].id });
  } catch (error) {
    console.error("Error creating copier:", error);
    return c.json({ error: "Failed to create copier" }, 500);
  }
});

app.put("/api/copiers/:id", async (c) => {
  try {
    const id = parseInt(c.req.param("id"));
    const { name, model, isColor, ipAddress, serialNumber, manufacturer, assetNumber, isActive, notes, building, room, adminUser, adminPass } = await c.req.json();
    if (!name || !model) return c.json({ error: "Name and model are required" }, 400);

    await pool.query(
      `UPDATE copiers SET name = $1, model = $2, is_color = $3, ip_address = $4, serial_number = $5, manufacturer = $6, asset_number = $7, is_active = $8, notes = $9, building = $10, room = $11, admin_user = $12, admin_pass = $13, updated_at = NOW() WHERE id = $14`,
      [name, model, isColor ? true : false, ipAddress || null, serialNumber || null, manufacturer || null, assetNumber || null, isActive !== false, notes || null, building || null, room || null, adminUser || null, adminPass || null, id]
    );
    await logDeviceEvent("edited", name, model, `${isColor ? "Color" : "B&W"}${ipAddress ? `, IP: ${ipAddress}` : ""}`);
    return c.json({ success: true });
  } catch (error) {
    console.error("Error updating copier:", error);
    return c.json({ error: "Failed to update copier" }, 500);
  }
});

app.delete("/api/copiers/:id", async (c) => {
  try {
    const id = parseInt(c.req.param("id"));
    const existing = await pool.query(`SELECT name, model FROM copiers WHERE id = $1`, [id]);
    const devName = existing.rows[0]?.name || "Unknown";
    const devModel = existing.rows[0]?.model || "Unknown";
    await Promise.all([
      pool.query(`DELETE FROM toners WHERE copier_id = $1`, [id]),
      pool.query(`DELETE FROM inventory_transactions WHERE copier_id = $1`, [id]),
    ]);
    await pool.query(`DELETE FROM copiers WHERE id = $1`, [id]);
    await logDeviceEvent("deleted", devName, devModel);
    return c.json({ success: true });
  } catch (error) {
    console.error("Error deleting copier:", error);
    return c.json({ error: "Failed to delete copier" }, 500);
  }
});

// ---------- Toners ----------

// Probe updates copier info from SNMP (serial number, only if not already set)
app.patch("/api/copiers/:id/snmp", async (c) => {
  const probeToken = c.req.header("X-Probe-Token");
  if (!probeToken || probeToken !== process.env.PROBE_TOKEN) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  const id = parseInt(c.req.param("id"));
  const { serialNumber } = await c.req.json();
  if (serialNumber) {
    await pool.query(
      `UPDATE copiers SET serial_number = $1, updated_at = NOW() WHERE id = $2 AND (serial_number IS NULL OR serial_number = '')`,
      [serialNumber, id]
    );
  }
  return c.json({ success: true });
});

// Probe upserts toner levels via SNMP
app.post("/api/toners/:copierId/sync", async (c) => {
  const probeToken = c.req.header("X-Probe-Token");
  if (!probeToken || probeToken !== process.env.PROBE_TOKEN) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  const copierId = parseInt(c.req.param("copierId"));
  const toners: Array<{ color: string; level: number; name: string; part_number?: string }> = await c.req.json();
  for (const t of toners) {
    const existing = await pool.query(
      `SELECT id FROM toners WHERE copier_id = $1 AND color = $2`,
      [copierId, t.color]
    );
    if (existing.rows.length > 0) {
      await pool.query(
        `UPDATE toners SET level = $1, name = $2, part_number = $3, updated_at = NOW() WHERE copier_id = $4 AND color = $5`,
        [t.level, t.name, t.part_number || null, copierId, t.color]
      );
    } else {
      await pool.query(
        `INSERT INTO toners (copier_id, color, level, name, part_number) VALUES ($1, $2, $3, $4, $5)`,
        [copierId, t.color, t.level, t.name, t.part_number || null]
      );
    }
  }
  return c.json({ success: true, updated: toners.length });
});

app.patch("/api/toners/:copierId/:color", async (c) => {
  try {
    const copierId = parseInt(c.req.param("copierId"));
    const color = c.req.param("color");
    const { level } = await c.req.json();
    const lvl = parseInt(level);

    if (isNaN(lvl) || lvl < 0 || lvl > 100)
      return c.json({ error: "Level must be between 0 and 100" }, 400);

    await pool.query(
      `UPDATE toners SET level = $1, updated_at = NOW() WHERE copier_id = $2 AND color = $3`,
      [lvl, copierId, color]
    );
    return c.json({ success: true });
  } catch (error) {
    console.error("Error updating toner:", error);
    return c.json({ error: "Failed to update toner level" }, 500);
  }
});

// ---------- Inventory ----------

app.get("/api/inventory", async (c) => {
  try {
    const inventory = await pool.query(`
      SELECT 
        ti.id, ti.color, ti.model_compatibility as "modelCompatibility",
        ti.quantity, ti.part_number as "partNumber", ti.barcode, ti.barcode2,
        (SELECT MAX(created_at) FROM inventory_transactions
         WHERE inventory_id = ti.id AND transaction_type = 'check-out') as "lastCheckoutDate"
      FROM toner_inventory ti
      ORDER BY ti.model_compatibility, ti.color
    `);

    const copierCounts = await pool.query(`
      SELECT model, COUNT(*)::int as count FROM copiers GROUP BY model
    `);

    const normalizeModel = (model: string): string => {
      const match = model.match(/(\d{3,4})/);
      return match ? match[1] : model.toLowerCase();
    };

    const normalizedCounts: Record<string, number> = {};
    for (const row of copierCounts.rows) {
      const normalized = normalizeModel(row.model);
      normalizedCounts[normalized] = (normalizedCounts[normalized] || 0) + row.count;
    }

    const countMap: Record<string, number> = {};
    for (const item of inventory.rows) {
      const normalized = normalizeModel(item.modelCompatibility);
      countMap[item.modelCompatibility] = normalizedCounts[normalized] || 0;
    }

    return c.json({ inventory: inventory.rows, copierCounts: countMap });
  } catch (error) {
    console.error("Error fetching inventory:", error);
    return c.json({ error: "Failed to fetch inventory" }, 500);
  }
});

app.post("/api/inventory/check-in", async (c) => {
  try {
    const { inventoryId, quantity, notes } = await c.req.json();

    await pool.query(
      `UPDATE toner_inventory SET quantity = quantity + $1, updated_at = NOW() WHERE id = $2`,
      [quantity, inventoryId]
    );
    await pool.query(
      `INSERT INTO inventory_transactions (inventory_id, transaction_type, quantity, notes) VALUES ($1, 'check-in', $2, $3)`,
      [inventoryId, quantity, notes || null]
    );
    return c.json({ success: true });
  } catch (error) {
    console.error("Error checking in:", error);
    return c.json({ error: "Failed to check in inventory" }, 500);
  }
});

app.post("/api/inventory/check-out", async (c) => {
  try {
    const { inventoryId, quantity, copierId, notes } = await c.req.json();

    const item = await pool.query(`SELECT quantity FROM toner_inventory WHERE id = $1`, [
      inventoryId,
    ]);
    if (item.rows.length === 0 || item.rows[0].quantity < quantity)
      return c.json({ error: "Insufficient inventory" }, 400);

    await Promise.all([
      pool.query(
        `UPDATE toner_inventory SET quantity = quantity - $1, updated_at = NOW() WHERE id = $2`,
        [quantity, inventoryId]
      ),
      pool.query(
        `INSERT INTO inventory_transactions (inventory_id, transaction_type, quantity, copier_id, notes) VALUES ($1, 'check-out', $2, $3, $4)`,
        [inventoryId, quantity, copierId || null, notes || null]
      ),
    ]);
    return c.json({ success: true });
  } catch (error) {
    console.error("Error checking out:", error);
    return c.json({ error: "Failed to check out inventory" }, 500);
  }
});

app.get("/api/inventory/overview", async (c) => {
  try {
    const [colorTotals, lowStock, recentTransactions] = await Promise.all([
      pool.query(`
        SELECT color, SUM(quantity)::int as total FROM toner_inventory GROUP BY color ORDER BY color
      `),
      pool.query(`
        SELECT id, color, model_compatibility as "modelCompatibility", quantity, part_number as "partNumber"
        FROM toner_inventory WHERE quantity < 3 ORDER BY quantity, model_compatibility
      `),
      pool.query(`
        SELECT t.id, t.transaction_type as "transactionType", t.quantity,
               t.notes, t.created_at as "createdAt",
               i.color, i.model_compatibility as "modelCompatibility",
               c.name as "copierName"
        FROM inventory_transactions t
        JOIN toner_inventory i ON t.inventory_id = i.id
        LEFT JOIN copiers c ON t.copier_id = c.id
        ORDER BY t.created_at DESC LIMIT 20
      `),
    ]);

    return c.json({
      colorTotals: colorTotals.rows,
      lowStock: lowStock.rows,
      recentTransactions: recentTransactions.rows,
    });
  } catch (error) {
    console.error("Error fetching overview:", error);
    return c.json({ error: "Failed to fetch overview" }, 500);
  }
});

app.post("/api/inventory", async (c) => {
  try {
    const { color, modelCompatibility, quantity, partNumber, barcode, barcode2 } = await c.req.json();
    if (!color || !modelCompatibility)
      return c.json({ error: "Color and model compatibility are required" }, 400);

    const result = await pool.query(
      `INSERT INTO toner_inventory (color, model_compatibility, quantity, part_number, barcode, barcode2) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [color, modelCompatibility, quantity || 0, partNumber || null, barcode || null, barcode2 || null]
    );
    return c.json({ success: true, id: result.rows[0].id });
  } catch (error) {
    console.error("Error creating inventory item:", error);
    return c.json({ error: "Failed to create inventory item" }, 500);
  }
});

app.put("/api/inventory/:id", async (c) => {
  try {
    const id = parseInt(c.req.param("id"));
    const { color, modelCompatibility, quantity, partNumber, barcode, barcode2 } = await c.req.json();
    if (!color || !modelCompatibility)
      return c.json({ error: "Color and model compatibility are required" }, 400);

    await pool.query(
      `UPDATE toner_inventory SET color=$1, model_compatibility=$2, quantity=$3, part_number=$4, barcode=$5, barcode2=$6, updated_at=NOW() WHERE id=$7`,
      [color, modelCompatibility, quantity || 0, partNumber || null, barcode || null, barcode2 || null, id]
    );
    return c.json({ success: true });
  } catch (error) {
    console.error("Error updating inventory item:", error);
    return c.json({ error: "Failed to update inventory item" }, 500);
  }
});

// Clear all transaction history
app.delete("/api/inventory/transactions/all", async (c) => {
  try {
    await pool.query(`DELETE FROM inventory_transactions`);
    return c.json({ success: true });
  } catch (error) {
    console.error("Error clearing transactions:", error);
    return c.json({ error: "Failed to clear transaction history" }, 500);
  }
});

// Full transactions list with copier details
app.get("/api/inventory/transactions", async (c) => {
  try {
    const copierId = c.req.query("copierId");
    let query = `
      SELECT t.id, t.transaction_type as "transactionType", t.quantity,
             t.notes, t.created_at as "createdAt",
             i.color, i.model_compatibility as "modelCompatibility",
             c.id as "copierId", c.name as "copierName", c.model as "copierModel",
             c.manufacturer as "copierManufacturer"
      FROM inventory_transactions t
      JOIN toner_inventory i ON t.inventory_id = i.id
      LEFT JOIN copiers c ON t.copier_id = c.id
    `;
    const params: any[] = [];
    if (copierId) {
      query += ` WHERE t.copier_id = $1`;
      params.push(parseInt(copierId));
    }
    query += ` ORDER BY t.created_at DESC LIMIT 100`;
    const result = await pool.query(query, params);
    return c.json(result.rows);
  } catch (error) {
    console.error("Error fetching transactions:", error);
    return c.json([], 200);
  }
});

app.delete("/api/inventory/:id", async (c) => {
  try {
    const id = parseInt(c.req.param("id"));
    await pool.query(`DELETE FROM toner_inventory WHERE id = $1`, [id]);
    return c.json({ success: true });
  } catch (error) {
    console.error("Error deleting inventory item:", error);
    return c.json({ error: "Failed to delete inventory item" }, 500);
  }
});

// ---------- Device Log ----------

app.get("/api/device-log", async (c) => {
  try {
    const result = await pool.query(
      `SELECT id, action, device_name as "deviceName", model, details, created_at as "createdAt"
       FROM device_log ORDER BY created_at DESC LIMIT 50`
    );
    return c.json(result.rows);
  } catch (error) {
    console.error("Error fetching device log:", error);
    return c.json([], 200);
  }
});

app.delete("/api/device-log/all", async (c) => {
  try {
    await pool.query(`DELETE FROM device_log`);
    return c.json({ success: true });
  } catch (error) {
    console.error("Error clearing device log:", error);
    return c.json({ error: "Failed to clear device log" }, 500);
  }
});



app.get("/api/settings/common-models", async (c) => {
  try {
    const result = await pool.query(
      `SELECT value FROM app_settings WHERE key = 'common_models_order'`
    );
    const models = result.rows.length
      ? JSON.parse(result.rows[0].value)
      : ["Kyocera 5002i", "Kyocera 5004i", "Kyocera 5052i"];
    return c.json({ models });
  } catch (error) {
    console.error("Error fetching common models:", error);
    return c.json({ error: "Failed to fetch common models" }, 500);
  }
});

app.post("/api/settings/common-models", async (c) => {
  try {
    const { models } = await c.req.json();
    await pool.query(
      `UPDATE app_settings SET value = $1, updated_at = NOW() WHERE key = 'common_models_order'`,
      [JSON.stringify(models)]
    );
    return c.json({ success: true });
  } catch (error) {
    console.error("Error updating common models:", error);
    return c.json({ error: "Failed to update common models" }, 500);
  }
});

// ---------- Buildings / Locations ----------

app.get("/api/settings/buildings", async (c) => {
  try {
    const result = await pool.query(
      `SELECT value FROM app_settings WHERE key = 'buildings'`
    );
    if (result.rows.length === 0) return c.json({ buildings: [] });
    return c.json({ buildings: JSON.parse(result.rows[0].value) });
  } catch (error) {
    return c.json({ buildings: [] });
  }
});

app.post("/api/settings/buildings", async (c) => {
  try {
    const { buildings } = await c.req.json();
    await pool.query(
      `INSERT INTO app_settings (key, value) VALUES ('buildings', $1)
       ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = NOW()`,
      [JSON.stringify(buildings)]
    );
    return c.json({ success: true });
  } catch (error) {
    console.error("Error saving buildings:", error);
    return c.json({ error: "Failed to save buildings" }, 500);
  }
});

// ---------- Work Orders ----------

// ---------- Work Orders ----------

app.get("/api/work-orders", async (c) => {
  try {
    const copierId = c.req.query("copierId");
    let query = `SELECT wo.id, wo.wo_number as "woNumber", wo.copier_id as "copierId",
                   wo.description, wo.status, wo.resolution, wo.priority,
                   wo.service_provider as "serviceProvider",
                   wo.created_at as "createdAt", wo.updated_at as "updatedAt",
                   wo.closed_at as "closedAt", c.name as "copierName", c.model as "copierModel",
                   c.manufacturer as "copierManufacturer", c.building, c.room
                 FROM work_orders wo
                 JOIN copiers c ON wo.copier_id = c.id`;
    const params: any[] = [];
    if (copierId) {
      query += ` WHERE wo.copier_id = $1`;
      params.push(parseInt(copierId));
    }
    query += ` ORDER BY wo.created_at DESC`;
    const result = await pool.query(query, params);
    return c.json(result.rows);
  } catch (error) {
    console.error("Error fetching work orders:", error);
    return c.json({ error: "Failed to fetch work orders" }, 500);
  }
});

app.get("/api/work-orders/:id", async (c) => {
  try {
    const id = parseInt(c.req.param("id"));
    const result = await pool.query(
      `SELECT wo.id, wo.wo_number as "woNumber", wo.copier_id as "copierId",
              wo.description, wo.status, wo.resolution, wo.priority,
              wo.service_provider as "serviceProvider",
              wo.created_at as "createdAt", wo.updated_at as "updatedAt",
              wo.closed_at as "closedAt", c.name as "copierName", c.model as "copierModel",
              c.manufacturer as "copierManufacturer", c.building, c.room
       FROM work_orders wo
       JOIN copiers c ON wo.copier_id = c.id
       WHERE wo.id = $1`,
      [id]
    );
    if (result.rows.length === 0) return c.json({ error: "Not found" }, 404);
    return c.json(result.rows[0]);
  } catch (error) {
    return c.json({ error: "Failed to fetch work order" }, 500);
  }
});

app.post("/api/work-orders", async (c) => {
  try {
    const { copierId, description, priority, serviceProvider } = await c.req.json();
    if (!copierId || !description) return c.json({ error: "Device and description required" }, 400);

    // Get next WO number
    const lastWO = await pool.query(
      `SELECT wo_number FROM work_orders ORDER BY id DESC LIMIT 1`
    );
    let nextNum = 1001;
    if (lastWO.rows.length > 0) {
      const lastNum = parseInt(lastWO.rows[0].wo_number.replace("WO", ""));
      nextNum = lastNum + 1;
    }
    const woNumber = `WO${nextNum}`;

    const result = await pool.query(
      `INSERT INTO work_orders (wo_number, copier_id, description, priority, status, service_provider)
       VALUES ($1, $2, $3, $4, 'open', $5) RETURNING id, wo_number as "woNumber"`,
      [woNumber, copierId, description, priority || "normal", serviceProvider || null]
    );

    // Log device event
    const copier = await pool.query(`SELECT name, model FROM copiers WHERE id = $1`, [copierId]);
    if (copier.rows.length > 0) {
      await logDeviceEvent("service", copier.rows[0].name, copier.rows[0].model, `Work order ${woNumber} created: ${description.substring(0, 100)}`);
    }

    return c.json({ success: true, id: result.rows[0].id, woNumber: result.rows[0].woNumber });
  } catch (error) {
    console.error("Error creating work order:", error);
    return c.json({ error: "Failed to create work order" }, 500);
  }
});

app.put("/api/work-orders/:id", async (c) => {
  try {
    const id = parseInt(c.req.param("id"));
    const { status, resolution, description, priority, serviceProvider } = await c.req.json();

    const updates: string[] = [];
    const values: any[] = [];
    let idx = 1;

    if (status !== undefined) { updates.push(`status = $${idx++}`); values.push(status); }
    if (resolution !== undefined) { updates.push(`resolution = $${idx++}`); values.push(resolution || null); }
    if (description !== undefined) { updates.push(`description = $${idx++}`); values.push(description); }
    if (priority !== undefined) { updates.push(`priority = $${idx++}`); values.push(priority); }
    if (serviceProvider !== undefined) { updates.push(`service_provider = $${idx++}`); values.push(serviceProvider || null); }
    if (status === "closed") { updates.push(`closed_at = NOW()`); }
    if (status === "open") { updates.push(`closed_at = NULL`); }
    updates.push(`updated_at = NOW()`);

    values.push(id);
    await pool.query(
      `UPDATE work_orders SET ${updates.join(", ")} WHERE id = $${idx}`,
      values
    );

    return c.json({ success: true });
  } catch (error) {
    console.error("Error updating work order:", error);
    return c.json({ error: "Failed to update work order" }, 500);
  }
});

app.delete("/api/work-orders/purge/closed", async (c) => {
  try {
    const days = parseInt(c.req.query("days") || "90");
    const result = await pool.query(
      `DELETE FROM work_orders WHERE status = 'closed' AND closed_at < NOW() - INTERVAL '1 day' * $1 RETURNING id`,
      [days]
    );
    return c.json({ success: true, deleted: result.rowCount });
  } catch (error) {
    console.error("Error purging work orders:", error);
    return c.json({ error: "Failed to purge work orders" }, 500);
  }
});

app.delete("/api/work-orders/:id", async (c) => {
  try {
    const id = parseInt(c.req.param("id"));
    await pool.query(`DELETE FROM work_orders WHERE id = $1`, [id]);
    return c.json({ success: true });
  } catch (error) {
    return c.json({ error: "Failed to delete work order" }, 500);
  }
});

// ---------- Serve static frontend ----------

app.use("/*", serveStatic({ root: "./dist" }));

// SPA fallback
app.get("/*", serveStatic({ root: "./dist", path: "index.html" }));

// ---------- Start ----------

const port = parseInt(process.env.PORT || "3000");
console.log(`TonerTrack server running on port ${port}`);
serve({ fetch: app.fetch, port });
