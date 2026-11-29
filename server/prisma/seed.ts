import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const at = (days: number, h: number, m = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(h, m, 0, 0);
  return d;
};

async function main() {
  await db.smsNotification.deleteMany();
  await db.notificationJob.deleteMany();
  await db.waitlistEntry.deleteMany();
  await db.customer.deleteMany();
  await db.fitnessClass.deleteMany();

  const specs: [string, Date, number, number, boolean?][] = [
    ["Power Yoga", at(1, 6), 24, 23], ["HIIT Burn", at(1, 18, 30), 20, 20], ["Reformer Pilates", at(2, 7, 15), 12, 10],
    ["Spin 45", at(3, 12), 30, 30], ["Boxing Fundamentals", at(3, 19), 16, 12], ["Mobility Lab", at(4, 8), 18, 18],
    ["Strength Foundations", at(5, 17, 30), 14, 11], ["Sunrise Barre", at(6, 9), 20, 0, true],
  ];
  const classes: Record<string, string> = {};
  for (const [name, startsAt, capacity, booked, cancelled] of specs) {
    classes[name] = (await db.fitnessClass.create({ data: { name, startsAt, capacity, booked, cancelled: !!cancelled } })).id;
  }

  // phone suffix 0196 / 0129 make the Twilio mock fail (see defaultMockRules)
  const queue: Record<string, [string, string][]> = {
    "Power Yoga": [["Maya Okafor", "0142"], ["Daniel Ruiz", "0177"], ["Jonas Weber", "0112"]],
    "Reformer Pilates": [["Priya Nair", "0108"], ["Leo Hartmann", "0163"], ["Nia Thompson", "0173"]],
    "HIIT Burn": [["Sofia Marin", "0129"], ["Aiden Cole", "0184"], ["Ravi Menon", "0147"]],
    "Spin 45": [["Hana Kimura", "0151"]],
    "Mobility Lab": [["Tomás Vidal", "0196"], ["Grace Liu", "0120"]],
    "Strength Foundations": [["Omar Haddad", "0135"], ["Ella Brooks", "0168"]],
  };
  for (const [cls, people] of Object.entries(queue)) {
    let position = 0;
    for (const [name, suffix] of people) {
      const phone = `+1415555${suffix}`;
      const customer = await db.customer.upsert({ where: { phone }, update: {}, create: { name, phone } });
      await db.waitlistEntry.create({ data: { classId: classes[cls]!, customerId: customer.id, position: ++position } });
    }
  }
  console.log("Seeded 8 classes, waitlists and customers.");
}

main().finally(() => db.$disconnect());
