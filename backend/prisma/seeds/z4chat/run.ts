import { PrismaClient } from "@prisma/client";
import { seedZ4chat } from ".";

const prisma = new PrismaClient();
seedZ4chat(prisma)
  .then((count) => console.log(`Z4chat: ${count} nhân vật, ${count} cốt truyện`))
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
