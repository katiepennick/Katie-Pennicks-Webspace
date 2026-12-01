const sitemap = require("@quasibit/eleventy-plugin-sitemap");
const yaml = require("js-yaml");

module.exports = function (eleventyConfig) {
  console.log("Eleventy config loaded ✅");

  // A number that changes on every build. Added to stylesheet links
  // (/css/base.css?v=...) so browsers fetch fresh CSS after each deploy
  // instead of using an old cached copy.
  eleventyConfig.addGlobalData("buildVersion", Date.now().toString());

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
  // Pass true to include the year: "13 Sept 2023", "Jan 2020", "2019".
  eleventyConfig.addFilter("pressDate", (value, withYear = false) => {
    const s = String(value || "");
    if (s.length < 7) return withYear ? s : "";
    const hasDay = s.length >= 10;
    const d = new Date((hasDay ? s : s + "-01") + "T00:00:00Z");
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-GB", {
      ...(hasDay ? { day: "numeric" } : {}),
      month: "short",
      ...(withYear ? { year: "numeric" } : {}),
      timeZone: "UTC",
    });
  });

  // Keep only list items whose `field` equals `value`, e.g. projects | where("status", "current")
  eleventyConfig.addFilter("where", (list, field, value) =>
    (list || []).filter((item) => item && item[field] === value)
  );

  // Sort list items newest first by their `date`
  eleventyConfig.addFilter("newestFirst", (list) =>
    [...(list || [])].sort((a, b) => String(b.date).localeCompare(String(a.date)))
  );

  // Noticeboard pixel icons. Each icon is drawn on a 13x10 grid:
  // "#" = filled pixel, "." = empty. Edit the pictures to change the icons.
  const NOTICE_ICONS = {
    speaking: {
      label: "Speaking",
      art: [
        ".###########.",
        "#...........#",
        "#...........#",
        "#...#.#.#...#",
        "#...........#",
        "#...........#",
        ".#..########.",
        "..#.#........",
        "...##........",
        "....#........",
      ],
    },
    teaching: {
      label: "Teaching",
      art: [
        "#############",
        "#...........#",
        "#.##.#..###.#",
        "#...........#",
        "#.###..##...#",
        "#...........#",
        "#############",
        "..#.......#..",
        ".#.........#.",
        "#...........#",
      ],
    },
    publication: {
      label: "Publication",
      art: [
        ".###.....###.",
        "#...##.##...#",
        "#.....#.....#",
        "#.....#.....#",
        "#.....#.....#",
        "#.....#.....#",
        "#.###.#.###.#",
        "##...###...##",
      ],
    },
    other: {
      label: "Other",
      art: [
        "....#####....",
        "...#.....#...",
        "..#.......#..",
        "..#..#.#..#..",
        "..#...#...#..",
        "...#..#..#...",
        "....#...#....",
        "....#####....",
        "....#####....",
        ".....###.....",
      ],
    },
  };

  function pixelSvg(art) {
    const width = 13;
    const height = 10;
    const top = Math.floor((height - art.length) / 2); // centre vertically
    let rects = "";
    art.forEach((row, y) => {
      // merge runs of "#" into single rectangles
      for (const m of row.matchAll(/#+/g)) {
        rects += `<rect x="${m.index}" y="${y + top}" width="${m[0].length}" height="1"/>`;
      }
    });
    return `<svg class="pixel-icon" viewBox="0 0 ${width} ${height}" aria-hidden="true" focusable="false" shape-rendering="crispEdges" fill="currentColor">${rects}</svg>`;
  }

  // {% noticeIcon "speaking" %} -> pixel icon + hidden label for screen readers
  // {% noticeIcon "speaking", true %} -> pixel icon + visible label (for the key)
  eleventyConfig.addShortcode("noticeIcon", (type, showLabel = false) => {
    const icon = NOTICE_ICONS[type] || NOTICE_ICONS.other;
    const labelClass = showLabel ? "notice-key-label" : "visually-hidden";
    return `${pixelSvg(icon.art)}<span class="${labelClass}">${icon.label}</span>`;
  });

  // Other pixel icons for use anywhere: {% pixelIcon "yarn" %}
  // Same 13x10 grid as the noticeboard icons.
  const PIXEL_ICONS = {
    arrowLeft: [
      "....#........",
      "...##........",
      "..###........",
      ".############",
      "#############",
      ".############",
      "..###........",
      "...##........",
      "....#........",
    ],
    yarn: [
      "...####......",
      ".##....##....",
      ".#.#..#.#....",
      "#.#..#..##...",
      "##..#..#.#...",
      "#..#..#.##...",
      "#.#..#.#.#...",
      ".#..#.#.#....",
      ".##..#.###...",
      "...####...###",
    ],
  };

  eleventyConfig.addShortcode("pixelIcon", (name) => {
    const art = PIXEL_ICONS[name] || (NOTICE_ICONS[name] && NOTICE_ICONS[name].art);
    return art ? pixelSvg(art) : "";
  });

  // Split a block of text into paragraphs (on blank lines)
  eleventyConfig.addFilter("paragraphs", (text) =>
    String(text || "")
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean)
  );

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
