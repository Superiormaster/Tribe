import {
  getDB,
  MESSAGE_SEQUENCE_STORE,
} from "@/lib/db";

type MessageSequence = {
  ownerId: number;
  nextSequence: number;
};

export async function getNextClientSequence(
  ownerId: number
): Promise<number> {

  const db = await getDB();

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS ${MESSAGE_SEQUENCE_STORE} (
      ownerId INTEGER PRIMARY KEY,
      nextSequence INTEGER NOT NULL DEFAULT 0
    );
  `);

  let nextSequence = 0;

  await db.withExclusiveTransactionAsync(
    async (txn) => {

      const existing =
        await txn.getFirstAsync<MessageSequence>(
          `
            SELECT ownerId, nextSequence
            FROM ${MESSAGE_SEQUENCE_STORE}
            WHERE ownerId = ?
          `,
          [ownerId]
        );

      nextSequence =
        (existing?.nextSequence ?? 0) + 1;

      await txn.runAsync(
        `
          INSERT INTO ${MESSAGE_SEQUENCE_STORE} (
            ownerId,
            nextSequence
          )
          VALUES (?, ?)

          ON CONFLICT(ownerId)
          DO UPDATE SET
            nextSequence = excluded.nextSequence
        `,
        [
          ownerId,
          nextSequence,
        ]
      );
    }
  );

  return nextSequence;
}