import fs from "fs";
import { pool } from "../config/db.js";
import { v7 as uuidv7 } from "uuid";

const data = JSON.parse(fs.readFileSync("./profiles.json", "utf-8"));

const seed = async () => {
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

  console.log("Seeding complete");
  process.exit();
};

seed();