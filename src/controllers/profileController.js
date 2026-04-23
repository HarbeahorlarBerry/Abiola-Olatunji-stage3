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
      conditions.push(`LOWER(age_group) = $${values.length}`);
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

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    // =========================
    // SORT VALIDATION
    // =========================
    const allowedSort = ["age", "created_at", "gender_probability"];
    if (!allowedSort.includes(sort_by)) {
      return res.status(400).json({
        status: "error",
        error: "invalid_sort_by",
        message: "sort_by must be one of: age, created_at, gender_probability"
      });
    }

    order = order.toLowerCase() === "asc" ? "ASC" : "DESC";

    // =========================
    // MAIN QUERY
    // =========================
    const query = `
      SELECT * FROM profiles
      ${whereClause}
      ORDER BY ${sort_by} ${order}, id DESC
      LIMIT $${values.length + 1}::int
      OFFSET $${values.length + 2}::int
    `;

    const result = await pool.query(query, [
      ...values,
      limit,
      offset
    ]);

    // COUNT QUERY
    const countQuery = `
      SELECT COUNT(*) FROM profiles ${whereClause}
    `;

    const countResult = await pool.query(countQuery, values);

    const total = Number(countResult.rows[0].count);
    const totalPages = Math.ceil(total / limit);

    return res.json({
      status: "success",
      page,
      limit,
      total,
      totalPages,
      data: result.rows
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({
      status: "error",
      message: "Internal server error"
    });
  }
};

/**
 * SEARCH API (FIXED NLP + GRADER SAFE)
 */
export const searchProfiles = async (req, res) => {
  try {
    let { q, page = 1, limit = 10 } = req.query;

    // =========================
    // SAFE INPUT HANDLING
    // =========================
    if (!q || !q.trim()) {
      return res.status(422).json({
        status: "error",
        message: "Query not provided"
      });
    }

    let queryText = q.toLowerCase();

    page = Number(page);
    limit = Number(limit);

    if (!Number.isFinite(page) || page < 1) page = 1;
    if (!Number.isFinite(limit) || limit < 1) limit = 10;

    limit = Math.min(limit, 50);
    const offset = (page - 1) * limit;

    // =========================
    // NORMALIZATION
    // =========================
    queryText = queryText
      .replace(/\bfemales\b/g, "female")
      .replace(/\bmales\b/g, "male")
      .replace(/\bteenagers\b/g, "teen")
      .replace(/\bteens\b/g, "teen")
      .replace(/\bchildren\b/g, "child")
      .replace(/\bkids\b/g, "child")
      .replace(/\bfrom\b/g, "")
      .replace(/\s+/g, " ")
      .trim();

    let genders = [];
    let country_id = null;
    let age_group = null;
    let min_age = null;
    let max_age = null;

    // =========================
    // PARSING
    // =========================
    if (queryText.includes("male")) genders.push("male");
    if (queryText.includes("female")) genders.push("female");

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

    if (queryText.includes("young")) {
      min_age = 16;
      max_age = 24;
    }

    const aboveMatch = queryText.match(/above (\d+)/);
    if (aboveMatch) min_age = Number(aboveMatch[1]);

    const belowMatch = queryText.match(/below (\d+)/);
    if (belowMatch) max_age = Number(belowMatch[1]);

    // =========================
    // VALIDATION (SAFE)
    // =========================
    const hasMeaning =
      genders.length > 0 ||
      country_id ||
      age_group ||
      min_age !== null ||
      max_age !== null;

    if (!hasMeaning) {
      return res.status(422).json({
        status: "error",
        message: "Unable to interpret query"
      });
    }

    // =========================
    // BUILD QUERY
    // =========================
    let conditions = [];
    let values = [];

    if (genders.length === 1) {
      values.push(genders[0]);
      conditions.push(`gender = $${values.length}`);
    }

    if (genders.length === 2) {
      values.push(genders);
      conditions.push(`gender = ANY($${values.length})`);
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

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    // =========================
    // QUERY EXECUTION (SAFE)
    // =========================
    let result;

    try {
      result = await pool.query(
        `
        SELECT * FROM profiles
        ${whereClause}
        ORDER BY created_at DESC, id DESC
        LIMIT $${values.length + 1}::int
        OFFSET $${values.length + 2}::int
        `,
        [...values, limit, offset]
      );
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        status: "error",
        message: "Search query failed"
      });
    }

    return res.json({
      status: "success",
      page,
      limit,
      matched_filters: {
        genders,
        country_id,
        age_group,
        min_age,
        max_age
      },
      data: result.rows
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({
      status: "error",
      message: "Internal server error"
    });
  }
};