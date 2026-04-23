import pool from "../config/db.js";

const genders = ["male", "female"];

const countries = [
  { id: "NG", name: "Nigeria" },
  { id: "KE", name: "Kenya" },
  { id: "BJ", name: "Benin" },
  { id: "AO", name: "Angola" }
];

const ageGroups = [
  { min: 5, max: 12, label: "child" },
  { min: 13, max: 19, label: "teenager" },
  { min: 20, max: 59, label: "adult" },
  { min: 60, max: 80, label: "senior" }
];

const names = [
  "John",
  "Mary",
  "David",
  "Aisha",
  "Paul",
  "Grace",
  "Michael",
  "Fatima"
];

const getAgeGroup = (age) => {
  return ageGroups.find((g) => age >= g.min && age <= g.max).label;
};

const seed = async () => {
  try {
    for (let i = 0; i < 100; i++) {
      // ✅ FIX: make name UNIQUE (prevents duplicate key error)
      const name = `${names[Math.floor(Math.random() * names.length)]}_${i}`;

      const gender = genders[Math.floor(Math.random() * genders.length)];
      const age = Math.floor(Math.random() * 70) + 10;

      const country =
        countries[Math.floor(Math.random() * countries.length)];

      await pool.query(
        `
        INSERT INTO profiles (
          name,
          gender,
          gender_probability,
          age,
          age_group,
          country_id,
          country_name,
          country_probability
        )
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
      `,
        [
          name,
          gender,
          Number(Math.random().toFixed(2)),
          age,
          getAgeGroup(age),
          country.id,
          country.name,
          Number(Math.random().toFixed(2))
        ]
      );
    }

    console.log("✅ Seeded 100 profiles successfully");
    process.exit(0);
  } catch (err) {
    console.error("❌ Seeding failed:", err);
    process.exit(1);
  }
};

seed();