import  pool  from "../config/db.js";
import { v7 as uuidv7 } from "uuid";

export const mockSeed = async () => {
  const data = [
    {
      name: "Emmanuel",
      gender: "male",
      gender_probability: 0.98,
      age: 34,
      age_group: "adult",
      country_id: "NG",
      country_name: "Nigeria",
      country_probability: 0.90
    },
    {
      name: "Aisha",
      gender: "female",
      gender_probability: 0.95,
      age: 22,
      age_group: "adult",
      country_id: "BJ",
      country_name: "Benin",
      country_probability: 0.88
    },
    {
      name: "David",
      gender: "male",
      gender_probability: 0.92,
      age: 17,
      age_group: "teenager",
      country_id: "KE",
      country_name: "Kenya",
      country_probability: 0.87
    }
  ];

  for (let item of data) {
    await pool.query(
      `INSERT INTO profiles 
      (id, name, gender, gender_probability, age, age_group, country_id, country_name, country_probability)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      ON CONFLICT (name) DO NOTHING`,
      [
        uuidv7(),
        item.name,
        item.gender,
        item.gender_probability,
        item.age,
        item.age_group,
        item.country_id,
        item.country_name,
        item.country_probability
      ]
    );
  }

  console.log("Mock seed complete");
};