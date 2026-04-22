export const parseQuery = (q) => {
  const text = q.toLowerCase();
  const filters = {};

  if (text.includes("male")) filters.gender = "male";
  if (text.includes("female")) filters.gender = "female";

  if (text.includes("young")) {
    filters.min_age = 16;
    filters.max_age = 24;
  }

  if (text.includes("adult")) filters.age_group = "adult";
  if (text.includes("teenager")) filters.age_group = "teenager";

  if (text.includes("nigeria")) filters.country_id = "NG";
  if (text.includes("kenya")) filters.country_id = "KE";

  return Object.keys(filters).length ? filters : null;
};