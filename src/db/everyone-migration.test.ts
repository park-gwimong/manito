import { readFile, readdir } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { expect, test } from "vitest";

test("0009: 기존 메모는 배정 대상에게 연결하고 마감·발표 완료만 이전 규칙으로 보존한다", async () => {
  const db = new PGlite();
  try {
    const migration = "0009_everyone_manito.sql";
    const files = (await readdir("drizzle")).filter((f) => f.endsWith(".sql") && f < migration).sort();
    for (const file of files) await db.exec(await readFile(`drizzle/${file}`, "utf8"));
    await db.exec(`
      INSERT INTO events (code, name, starts_at, ends_at, mission_count, status)
        SELECT s, s, now(), now() + interval '7 days', 0, s
        FROM unnest(ARRAY['preparing', 'active', 'closed', 'revealed']) AS s;
      INSERT INTO participants (event_id, name)
        SELECT id, n FROM events CROSS JOIN unnest(ARRAY['giver', 'receiver']) AS n WHERE status <> 'preparing';
      INSERT INTO assignments (event_id, giver_id, receiver_id)
        SELECT g.event_id, g.id, r.id FROM participants g JOIN participants r ON r.event_id = g.event_id
        WHERE g.name = 'giver' AND r.name = 'receiver';
      INSERT INTO secret_deeds (event_id, giver_id, body) SELECT event_id, giver_id, '기존 메모' FROM assignments;
    `);
    await db.exec(await readFile(`drizzle/${migration}`, "utf8"));
    const versions = await db.query("SELECT status, rules_version FROM events ORDER BY status");
    expect(versions.rows).toEqual([
      { status: "active", rules_version: 2 }, { status: "closed", rules_version: 1 },
      { status: "preparing", rules_version: 2 }, { status: "revealed", rules_version: 1 },
    ]);
    const deeds = await db.query(`SELECT d.body, d.assigned FROM secret_deeds d JOIN assignments a
      ON d.event_id = a.event_id AND d.giver_id = a.giver_id AND d.receiver_id = a.receiver_id`);
    expect(deeds.rows).toEqual(Array(3).fill({ body: "기존 메모", assigned: true }));
  } finally {
    await db.close();
  }
});
