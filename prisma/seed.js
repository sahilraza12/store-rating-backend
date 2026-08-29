const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const adminEmail = 'admin@storerating.com';
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });

  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash('Admin@123456', 10);
    await prisma.user.create({
      data: {
        name: 'System Super Administrator', // >= 20 chars
        email: adminEmail,
        password: hashedPassword,
        address: 'HQ Central Administration Office, Tech Park, Ludhiana',
        role: 'ADMIN'
      }
    });
    console.log('Admin user seeded: admin@storerating.com / Admin@123456');
  }
}

main()
  .catch((e) => console.error(e))
  .finally(async () => await prisma.$disconnect());