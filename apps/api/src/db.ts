import "./config";
import { PrismaClient, Prisma } from "@prisma/client";
export const db = new PrismaClient();
export type Tx = Prisma.TransactionClient;

export async function transaction<T>(run: (tx: Tx) => Promise<T>) {
  for (let retry = 0; ; retry++) {
    try {
      return await db.$transaction(run, { maxWait: 5000, timeout: 12000 });
    } catch (error) {
      if (
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        !["P2034", "P2010"].includes(error.code) ||
        (error.code === "P2010" &&
          !["1213", "1205"].includes(String(error.meta?.code))) ||
        retry >= 2
      )
        throw error;
    }
  }
}
