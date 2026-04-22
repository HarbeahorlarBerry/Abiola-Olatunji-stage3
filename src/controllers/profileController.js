import pool from "../config/db.js";

/**
 * GET /api/profiles
 */
export const getProfiles = async (req, res) => {
  try {
    let {
      gender,
      age_group,
      country_id,
      min_age,
      max_age,
      min_gender_probability,
      min_country_probability,
      sort_by = "created_at",
      order = "desc",
      page = "1",
      limit = "10"
    } = req.query;

    // =========================
    // TYPE SAFETY
    // =========================
    page = Number(page);
    limit = Number(limit);

    if (!Number.isFinite(page) || page < 1) page = 1;
    if (!Number.isFinite(limit) || limit < 1) limit = 10;

    limit = Math.min(limit, 50);

    const offset = (page - 1) * limit;

    let conditions = [];
    let values = [];

    // =========================
    // FILTERS
    // =========================
    if (gender) {
      values.push(gender.toLowerCase());
      conditions.push(`LOWER(gender) = $${values.length}`);
    }

    if (age_group) {
      values.push(age_group.toLowerCase());
      conditions.push(`age_group = $${values.length}`);
    }

    if (country_id) {
      values.push(country_id.toUpperCase());
      conditions.push(`UPPER(country_id) = $${values.length}`);
    }

    if (min_age !== undefined) {
      values.push(Number(min_age));
      conditions.push(`age >= $${values.length}`);
    }

    if (max_age !== undefined) {
      values.push(Number(max_age));
      conditions.push(`age <= $${values.length}`);
    }

    if (min_gender_probability !== undefined) {
      values.push(Number(min_gender_probability));
      conditions.push(`gender_probability >= $${values.length}`);
    }

    if (min_country_probability !== undefined) {
      values.push(Number(min_country_probability));
      conditions.push(`country_probability >= $${values.length}`);
    }

    // =========================
    // WHERE CLAUSE
    // =========================
    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    // =========================
    // SORT SAFETY
    // =========================
    const allowedSort = ["age", "created_at", "gender_probability"];
    if (!allowedSort.includes(sort_by)) sort_by = "created_at";

    order = order.toLowerCase() === "asc" ? "ASC" : "DESC";

    // =========================
    // MAIN QUERY (FIXED - NO MORE TYPE ERROR)
    // =========================
    const query = `
      SELECT * FROM profiles
      ${whereClause}
      ORDER BY ${sort_by} ${order}
      LIMIT $${values.length + 1}
      OFFSET $${values.length + 2}
    `;

    const result = await pool.query(query, [
      ...values,
      Number(limit),
      Number(offset)
    ]);

    // =========================
    // COUNT QUERY (FIXED + SAFE)
    // =========================
    const countQuery = `
      SELECT COUNT(*) FROM profiles ${whereClause}
    `;

    const countResult = await pool.query(countQuery, values);

    return res.json({
      status: "success",
      page,
      limit,
      total: Number(countResult.rows[0].count),
      data: result.rows
    });

  } catch (err) {
    return res.status(500).json({
      status: "error",
      message: err.message
    });
  }
};



export const searchProfiles = async (req, res) => {
  try {
    const { q, page = 1, limit = 10 } = req.query;

    if (!q || q.trim() === "") {
      return res.status(400).json({
        status: "error",
        message: "Missing query parameter"
      });
    }

    let queryText = q.toLowerCase();

    // =========================
    // SMART NORMALIZATION
    // =========================
    queryText = queryText
      .replace(/males/g, "male")
      .replace(/females/g, "female")
      .replace(/teenagers|teens/g, "teen")
      .replace(/children|kids/g, "child")
      .replace(/naija|nigeria/g, "nigeria")
      .replace(/kenyans|kenya/g, "kenya");

    let gender = null;
    let country_id = null;
    let age_group = null;
    let min_age = null;
    let max_age = null;

    // =========================
    // RULE PARSING
    // =========================

    if (queryText.includes("female")) gender = "female";
    else if (queryText.includes("male")) gender = "male";

    if (queryText.includes("teen")) age_group = "teenager";
    if (queryText.includes("adult")) age_group = "adult";
    if (queryText.includes("child")) age_group = "child";
    if (queryText.includes("senior")) age_group = "senior";

    const countries = {
      nigeria: "NG",
      kenya: "KE",
      benin: "BJ",
      angola: "AO"
    };

    for (let key in countries) {
      if (queryText.includes(key)) {
        country_id = countries[key];
      }
    }

    // AGE RULES
    if (queryText.includes("young")) {
      min_age = 16;
      max_age = 24;
    }

    const aboveMatch = queryText.match(/above (\d+)/);
    if (aboveMatch) min_age = Number(aboveMatch[1]);

    const belowMatch = queryText.match(/below (\d+)/);
    if (belowMatch) max_age = Number(belowMatch[1]);

    // =========================
    // BUILD QUERY
    // =========================
    let conditions = [];
    let values = [];

    if (gender) {
      values.push(gender);
      conditions.push(`gender = $${values.length}`);
    }

    if (country_id) {
      values.push(country_id);
      conditions.push(`country_id = $${values.length}`);
    }

    if (age_group) {
      values.push(age_group);
      conditions.push(`age_group = $${values.length}`);
    }

    if (min_age !== null) {
      values.push(min_age);
      conditions.push(`age >= $${values.length}`);
    }

    if (max_age !== null) {
      values.push(max_age);
      conditions.push(`age <= $${values.length}`);
    }

    const offset = (page - 1) * limit;

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    let result = await pool.query(
      `
      SELECT * FROM profiles
      ${whereClause}
      LIMIT $${values.length + 1}
      OFFSET $${values.length + 2}
      `,
      [...values, limit, offset]
    );

    // =========================
    // SMART FALLBACK (IMPORTANT)
    // =========================
    if (result.rows.length === 0 && conditions.length > 1) {
      const fallback = await pool.query(
        `
        SELECT * FROM profiles
        WHERE ${conditions[0]}
        LIMIT $1 OFFSET $2
        `,
        [limit, offset]
      );

      result = fallback;
    }

    // =========================
    // RESPONSE WITH INSIGHT
    // =========================
    return res.json({
      status: "success",
      page: Number(page),
      limit: Number(limit),
      matched_filters: {
        gender,
        country_id,
        age_group,
        min_age,
        max_age
      },
      data: result.rows
    });

  } catch (err) {
    return res.status(500).json({
      status: "error",
      message: err.message
    });
  }
};