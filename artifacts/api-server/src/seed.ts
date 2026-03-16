import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { users, teams, sections, userTeamAccess } from "@workspace/db/schema";

async function seed() {
  console.log("Seeding database...");

  const existingUsers = await db.select().from(users);
  if (existingUsers.length > 0) {
    console.log("Database already seeded, skipping.");
    process.exit(0);
  }

  const [defaultSection] = await db
    .insert(sections)
    .values([{ name: "CUSO" }])
    .returning();

  console.log("Created default section: CUSO");

  const createdTeams = await db
    .insert(teams)
    .values([
      { name: "CRM", sectionId: defaultSection.id },
      { name: "APIM", sectionId: defaultSection.id },
      { name: "ePayment", sectionId: defaultSection.id },
    ])
    .returning();

  console.log(`Created ${createdTeams.length} teams`);

  const adminHash = await bcrypt.hash("admin123", 12);
  const userHash = await bcrypt.hash("user123", 12);

  const createdUsers = await db
    .insert(users)
    .values([
      {
        username: "admin",
        email: "admin@saqer.ai",
        passwordHash: adminHash,
        fullName: "Sarah Jenkins",
        role: "admin",
        isAdmin: true,
      },
      {
        username: "crm_user",
        email: "crm@saqer.ai",
        passwordHash: userHash,
        fullName: "Ahmed Al-Rashidi",
        role: "user",
        isAdmin: false,
      },
      {
        username: "apim_user",
        email: "apim@saqer.ai",
        passwordHash: userHash,
        fullName: "Sara Al-Mansouri",
        role: "user",
        isAdmin: false,
      },
    ])
    .returning();

  console.log(`Created ${createdUsers.length} users`);

  const crmUser = createdUsers.find((u) => u.email === "crm@saqer.ai")!;
  const apimUser = createdUsers.find((u) => u.email === "apim@saqer.ai")!;
  const crmTeam = createdTeams.find((t) => t.name === "CRM")!;
  const apimTeam = createdTeams.find((t) => t.name === "APIM")!;

  await db.insert(userTeamAccess).values([
    { userId: crmUser.id, teamId: crmTeam.id, sectionId: defaultSection.id },
    { userId: apimUser.id, teamId: apimTeam.id, sectionId: defaultSection.id },
  ]);

  console.log("Assigned team access");
  console.log("\nSeed complete! Test accounts:");
  console.log("  Admin: admin@saqer.ai / admin123 (all teams)");
  console.log("  CRM:   crm@saqer.ai / user123 (CRM only)");
  console.log("  APIM:  apim@saqer.ai / user123 (APIM only)");

  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
