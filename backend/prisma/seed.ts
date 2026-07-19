import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// Idempotent: wipes demo data (FK-safe order) then recreates a known state.
// Sample login password for every seeded account: "Password123!".
async function main() {
  await prisma.booking.deleteMany();
  await prisma.providerService.deleteMany();
  await prisma.providerAvailability.deleteMany();
  await prisma.service.deleteMany();
  await prisma.serviceCategory.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash('Password123!', 10);
  const mk = (name: string, email: string, role: 'ADMIN' | 'PROVIDER' | 'CUSTOMER', phone: string) =>
    prisma.user.create({ data: { name, email, role, phone, passwordHash } });

  const admin = await mk('Admin User', 'admin@demo.dev', 'ADMIN', '0500000000');
  const provider1 = await mk('Priya Provider', 'provider1@demo.dev', 'PROVIDER', '0500000001');
  const provider2 = await mk('Sam Service', 'provider2@demo.dev', 'PROVIDER', '0500000002');
  const customer1 = await mk('Cathy Customer', 'customer1@demo.dev', 'CUSTOMER', '0500000003');
  const customer2 = await mk('Carl Client', 'customer2@demo.dev', 'CUSTOMER', '0500000004');

  const [cleaning, repairs, beauty, tutoring] = await Promise.all([
    prisma.serviceCategory.create({ data: { name: 'Cleaning', description: 'Home & office cleaning' } }),
    prisma.serviceCategory.create({ data: { name: 'Repairs', description: 'Appliance & home repairs' } }),
    prisma.serviceCategory.create({ data: { name: 'Beauty', description: 'At-home beauty services' } }),
    prisma.serviceCategory.create({ data: { name: 'Tutoring', description: 'Private lessons' } }),
  ]);

  const svc = (categoryId: number, name: string, price: number, durationMinutes: number) =>
    prisma.service.create({ data: { categoryId, name, price, durationMinutes } });

  const deepClean = await svc(cleaning.id, 'Deep House Cleaning', 80, 120);
  const officeClean = await svc(cleaning.id, 'Office Cleaning', 120, 180);
  const acRepair = await svc(repairs.id, 'AC Repair', 60, 90);
  const plumbing = await svc(repairs.id, 'Plumbing Fix', 70, 60);
  const haircut = await svc(beauty.id, 'Haircut at Home', 40, 45);
  const mathTutor = await svc(tutoring.id, 'Math Tutoring', 30, 60);

  await prisma.providerService.createMany({
    data: [
      { providerId: provider1.id, serviceId: deepClean.id },
      { providerId: provider1.id, serviceId: officeClean.id },
      { providerId: provider1.id, serviceId: acRepair.id },
      { providerId: provider2.id, serviceId: plumbing.id },
      { providerId: provider2.id, serviceId: haircut.id },
      { providerId: provider2.id, serviceId: mathTutor.id },
    ],
  });

  const weekdays = [1, 2, 3, 4, 5];
  await prisma.providerAvailability.createMany({
    data: [provider1.id, provider2.id].flatMap((providerId) =>
      weekdays.map((dayOfWeek) => ({ providerId, dayOfWeek, startTime: '09:00', endTime: '17:00' })),
    ),
  });

  const soon = new Date(Date.now() + 2 * 86400000);
  const later = new Date(Date.now() + 4 * 86400000);
  await prisma.booking.create({
    data: { customerId: customer1.id, providerId: provider1.id, serviceId: deepClean.id, scheduledAt: soon, status: 'PENDING', address: '123 Main St', notes: 'Please bring eco supplies' },
  });
  await prisma.booking.create({
    data: { customerId: customer2.id, providerId: provider2.id, serviceId: haircut.id, scheduledAt: later, status: 'ACCEPTED', address: '456 Oak Ave' },
  });

  // eslint-disable-next-line no-console
  console.log('Seed complete. Login with any *@demo.dev / Password123!  (admin: admin@demo.dev)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
