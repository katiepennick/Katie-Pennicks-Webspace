const sitemap = require("@quasibit/eleventy-plugin-sitemap");
const yaml = require("js-yaml");

module.exports = function (eleventyConfig) {
  console.log("Eleventy config loaded ✅");

  // Let files in _data/ be written in YAML (e.g. _data/press.yaml)
  eleventyConfig.addDataExtension("yaml", (contents) => yaml.load(contents));

  // Press page: sort newest first and group by year
  // Returns [{ year: "2023", items: [...] }, ...]
  eleventyConfig.addFilter("pressByYear", (entries) => {
    const sorted = [...(entries || [])].sort((a, b) =>
      String(b.date).localeCompare(String(a.date))
    );
    const groups = [];
    for (const entry of sorted) {
      const year = String(entry.date).slice(0, 4);
      let group = groups[groups.length - 1];
      if (!group || group.year !== year) {
        group = { year, items: [] };
        groups.push(group);
      }
      group.items.push(entry);
    }
    return groups;
  });

  // Press page: "2023-09-13" -> "13 Sept", "2020-01" -> "Jan".
  // Year-only dates show nothing (the year heading covers it).
  eleventyConfig.addFilter("pressDate", (value) => {
    const s = String(value || "");
    if (s.length < 7) return "";
    const hasDay = s.length >= 10;
    const d = new Date((hasDay ? s : s + "-01") + "T00:00:00Z");
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-GB", {
      ...(hasDay ? { day: "numeric" } : {}),
      month: "short",
      timeZone: "UTC",
    });
  });

  // Plugins
  eleventyConfig.addPlugin(sitemap, {
    sitemap: {
      hostname: "https://katiepennick.com",
    },
  });

  // Passthrough copies
  eleventyConfig.addPassthroughCopy({ css: "css" });
  eleventyConfig.addPassthroughCopy({ images: "images" });
  eleventyConfig.addPassthroughCopy({ fonts: "fonts" });
  eleventyConfig.addPassthroughCopy("js");
  eleventyConfig.addPassthroughCopy("robots.txt");
  eleventyConfig.addPassthroughCopy("neocities.png");
  eleventyConfig.addPassthroughCopy("favicon.png");

  // ✅ Human-friendly date filter for Nunjucks
  eleventyConfig.addNunjucksFilter("dateIso", (value) => {
    if (!value) return "";
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toISOString();
  });

  eleventyConfig.addNunjucksFilter("readableDate", (value) => {
    if (!value) return "";
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return "";

    // "Mon Dec 22 2025"
    const parts = d
      .toLocaleDateString("en-GB", {
        weekday: "short",
        month: "short",
        day: "2-digit",
        year: "numeric",
      })
      .split(" ");

    // toLocaleDateString often gives "Mon, 22 Dec 2025" in en-GB
    // Remove any trailing comma from weekday
    parts[0] = parts[0].replace(",", "");
    return parts.join(" ");
  });

  eleventyConfig.addCollection("topicTags", (collectionApi) => {
    const structural = new Set(["post", "desk", "shelf", "trunk"]);

    const tags = new Set();
    collectionApi.getFilteredByTag("post").forEach((item) => {
      (item.data.tags || []).forEach((t) => {
        if (!structural.has(t)) tags.add(t);
      });
    });

    return Array.from(tags).sort((a, b) => a.localeCompare(b));
  });

  return {
    dir: {
      input: ".",
      includes: "_includes",
      output: "_site",
    },
  };
};
