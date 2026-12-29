import { jsPDF } from "jspdf";

const PAGE = { width: 595.28, height: 841.89, margin: 44 };
const CONTENT_WIDTH = PAGE.width - PAGE.margin * 2;
const CONTENT_BOTTOM = PAGE.height - 62;

const COLORS = {
  ink: [18, 48, 46],
  teal: [11, 110, 105],
  deep: [7, 63, 74],
  sun: [255, 179, 71],
  muted: [84, 111, 108],
  body: [58, 83, 81],
  line: [213, 228, 225],
  mist: [232, 244, 242],
  card: [249, 252, 251],
  timePill: [255, 240, 218],
  white: [255, 255, 255],
  headerMeta: [190, 226, 222],
  headerAccent: [15, 91, 96],
};

const STOP = {
  padTop: 13,
  padBottom: 13,
  badgeX: 25,
  contentLeft: 50,
  rightPad: 14,
  timeHeight: 16,
  timeSize: 8,
  timeGap: 8,
  nameSize: 11.5,
  nameLineHeight: 15,
  whyGap: 4,
  whySize: 9.5,
  whyLineHeight: 13.5,
  linkGap: 6,
  linkSize: 8,
  linkLineHeight: 9,
};
const STOP_CONTENT_WIDTH = CONTENT_WIDTH - STOP.contentLeft - STOP.rightPad;

const REPLACEMENTS = [
  [/[\u2018\u2019\u201A\u201B\u2032]/g, "'"],
  [/[\u201C\u201D\u201E\u201F\u2033]/g, '"'],
  [/[\u2010-\u2015\u2212]/g, "-"],
  [/\u2026/g, "..."],
  [/\u20B9/g, "Rs. "],
  [/\u2192/g, "->"],
  [/[\u2022\u25CF\u25AA]/g, "-"],
  [/[\u00A0\u2000-\u200B\u202F\u205F\u3000]/g, " "],
];

// The built-in PDF fonts only cover WinAnsi, so map common typography and
// drop anything they cannot draw instead of producing garbled glyphs.
function toPdfText(value) {
  let text = String(value ?? "");
  for (const [pattern, replacement] of REPLACEMENTS) text = text.replace(pattern, replacement);
  return text
    .replace(/[^\x20-\x7E\xA0-\xFF\u0152\u0153\u0160\u0161\u0178\u017D\u017E\u0192\u02C6\u02DC\u20AC\u2122]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function fitText(doc, text, maxWidth) {
  if (doc.getTextWidth(text) <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && doc.getTextWidth(`${trimmed}...`) > maxWidth) {
    trimmed = trimmed.slice(0, -1).trimEnd();
  }
  return `${trimmed}...`;
}

function fitLines(doc, text, maxWidth, maxLines) {
  if (!text) return [];
  const lines = doc.splitTextToSize(text, maxWidth);
  if (lines.length <= maxLines) return lines;

  const clamped = lines.slice(0, maxLines);
  const last = clamped[maxLines - 1];
  let shortened = last;
  while (shortened.length > 1 && doc.getTextWidth(`${shortened}...`) > maxWidth) {
    shortened = shortened.slice(0, -1).trimEnd();
  }
  clamped[maxLines - 1] = `${shortened}...`;
  return clamped;
}

function mapUrl(stop) {
  if (!stop || stop.lat === null || stop.lat === undefined || stop.lat === "") return null;
  if (stop.lng === null || stop.lng === undefined || stop.lng === "") return null;
  const lat = Number(stop.lat);
  const lng = Number(stop.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

function normalizeTrip(trip) {
  const title = toPdfText(trip?.title) || "Travel itinerary";
  const days = Array.isArray(trip?.days)
    ? trip.days.map((day) => ({
        theme: toPdfText(day?.theme),
        stops: Array.isArray(day?.stops) ? day.stops : [],
      }))
    : [];
  const meta = trip?.meta && typeof trip.meta === "object" ? trip.meta : {};
  const details = [toPdfText(meta.destination), toPdfText(meta.budget), toPdfText(meta.interests)]
    .filter(Boolean)
    .join("  ·  ");
  return { title, days, details };
}

function statsLine(days) {
  const stopCount = days.reduce((total, day) => total + day.stops.length, 0);
  const dayLabel = `${days.length} ${days.length === 1 ? "day" : "days"}`;
  const stopLabel = `${stopCount} ${stopCount === 1 ? "stop" : "stops"}`;
  return `${dayLabel}  ·  ${stopLabel}`;
}

function drawHeader(doc, title, meta, details) {
  const x = PAGE.margin;
  const textX = x + 24;
  const innerWidth = CONTENT_WIDTH - 48;
  const top = PAGE.margin;
  const padTop = 24;
  const eyebrowHeight = 9;
  const titleGap = 11;
  const metaGap = 9;
  const metaHeight = 11;
  const detailsGap = 5;
  const detailsHeight = 11;
  const padBottom = 22;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  let titleSize = 22;
  let titleLines = doc.splitTextToSize(title, innerWidth);
  if (titleLines.length > 2) {
    titleSize = 18;
    doc.setFontSize(titleSize);
    titleLines = doc.splitTextToSize(title, innerWidth);
  }
  if (titleLines.length > 3) {
    titleLines = titleLines.slice(0, 3);
    const last = titleLines[2];
    let shortened = last;
    while (shortened.length > 1 && doc.getTextWidth(`${shortened}...`) > innerWidth) {
      shortened = shortened.slice(0, -1).trimEnd();
    }
    titleLines[2] = `${shortened}...`;
  }
  const titleLineHeight = titleSize * 1.2;
  const detailsBlock = details ? detailsGap + detailsHeight : 0;
  const headerHeight =
    padTop +
    eyebrowHeight +
    titleGap +
    titleLines.length * titleLineHeight +
    metaGap +
    metaHeight +
    detailsBlock +
    padBottom;

  doc.setFillColor(...COLORS.deep);
  doc.roundedRect(x, top, CONTENT_WIDTH, headerHeight, 14, 14, "F");

  // Subtle inset accent on the right keeps the banner from feeling flat.
  doc.setFillColor(...COLORS.headerAccent);
  doc.circle(x + CONTENT_WIDTH - 34, top + 34, 16, "F");
  doc.setFillColor(...COLORS.sun);
  doc.circle(x + CONTENT_WIDTH - 34, top + 34, 5, "F");

  const eyebrowY = top + padTop + 8;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...COLORS.sun);
  doc.text("AI TRAVEL PLANNER", textX, eyebrowY, { charSpace: 1.5 });
  doc.setCharSpace(0);

  const titleTop = top + padTop + eyebrowHeight + titleGap;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(titleSize);
  doc.setTextColor(...COLORS.white);
  titleLines.forEach((line, index) => {
    doc.text(line, textX, titleTop + titleSize * 0.8 + index * titleLineHeight);
  });

  const statsBaseline = titleTop + titleLines.length * titleLineHeight + metaGap + 8.5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.headerMeta);
  doc.text(meta, textX, statsBaseline);

  if (details) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.headerMeta);
    doc.text(fitText(doc, details, innerWidth - 64), textX, statsBaseline + detailsGap + 9.5);
  }

  return top + headerHeight + 24;
}

function drawContinuationHeader(doc, title) {
  const top = PAGE.margin;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...COLORS.teal);
  doc.text("AI TRAVEL PLANNER", PAGE.margin, top + 8, { charSpace: 1.1 });
  doc.setCharSpace(0);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...COLORS.muted);
  doc.text(fitText(doc, title, CONTENT_WIDTH - 170), PAGE.width - PAGE.margin, top + 8, { align: "right" });

  doc.setDrawColor(...COLORS.line);
  doc.setLineWidth(0.75);
  doc.line(PAGE.margin, top + 18, PAGE.width - PAGE.margin, top + 18);
  return top + 38;
}

function layoutDayBanner(doc, dayNumber, theme) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  const label = `DAY ${dayNumber}`;
  const labelWidth = doc.getTextWidth(label) + 24;
  const labelHeight = 20;
  const themeX = PAGE.margin + 12 + labelWidth + 10;
  const themeWidth = CONTENT_WIDTH - (themeX - PAGE.margin) - 14;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13.5);
  const themeLines = fitLines(doc, theme, themeWidth, 3);
  const themeLineHeight = 17;
  return {
    label,
    labelWidth,
    labelHeight,
    labelX: PAGE.margin + 12,
    themeX,
    themeLines,
    themeLineHeight,
    height: Math.max(38, themeLines.length * themeLineHeight + 16),
  };
}

function drawDayBanner(doc, y, layout) {
  doc.setFillColor(...COLORS.mist);
  doc.roundedRect(PAGE.margin, y, CONTENT_WIDTH, layout.height, 10, 10, "F");

  const labelY = y + (layout.height - layout.labelHeight) / 2;
  doc.setFillColor(...COLORS.teal);
  doc.roundedRect(layout.labelX, labelY, layout.labelWidth, layout.labelHeight, 10, 10, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...COLORS.white);
  doc.text(layout.label, layout.labelX + layout.labelWidth / 2, labelY + 10 + 2.8, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13.5);
  doc.setTextColor(...COLORS.teal);
  const themeTop = y + (layout.height - layout.themeLines.length * layout.themeLineHeight) / 2;
  layout.themeLines.forEach((line, index) => {
    doc.text(line, layout.themeX, themeTop + 12.8 + index * layout.themeLineHeight);
  });
  return y + layout.height + 10;
}

function drawDayContinuation(doc, y, dayNumber, theme) {
  const label = theme ? `Day ${dayNumber}  ·  ${theme}  (continued)` : `Day ${dayNumber}  (continued)`;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.teal);
  doc.text(fitText(doc, label, CONTENT_WIDTH), PAGE.margin, y + 9);
  doc.setDrawColor(...COLORS.line);
  doc.setLineWidth(0.75);
  doc.line(PAGE.margin, y + 17, PAGE.width - PAGE.margin, y + 17);
  return y + 29;
}

function layoutStop(doc, stop, number) {
  const time = toPdfText(stop?.time);
  const name = toPdfText(stop?.name) || `Stop ${number}`;
  const why = toPdfText(stop?.why);
  const url = mapUrl(stop);

  let timeLabel = "";
  let timePillWidth = 0;
  if (time) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(STOP.timeSize);
    timeLabel = fitText(doc, time, STOP_CONTENT_WIDTH - 16);
    timePillWidth = doc.getTextWidth(timeLabel) + 16;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(STOP.nameSize);
  const nameLines = fitLines(doc, name, STOP_CONTENT_WIDTH, 4);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(STOP.whySize);
  const whyLines = fitLines(doc, why, STOP_CONTENT_WIDTH, 14);

  let height = STOP.padTop;
  if (timeLabel) height += STOP.timeHeight + STOP.timeGap;
  height += nameLines.length * STOP.nameLineHeight;
  if (whyLines.length) height += STOP.whyGap + whyLines.length * STOP.whyLineHeight;
  if (url) height += STOP.linkGap + STOP.linkLineHeight;
  height += STOP.padBottom;

  return { timeLabel, timePillWidth, nameLines, whyLines, url, height };
}

function drawStop(doc, y, stop, number) {
  const layout = layoutStop(doc, stop, number);
  const x = PAGE.margin;
  const contentX = x + STOP.contentLeft;

  doc.setFillColor(...COLORS.card);
  doc.setDrawColor(...COLORS.line);
  doc.setLineWidth(0.75);
  doc.roundedRect(x, y, CONTENT_WIDTH, layout.height, 10, 10, "FD");

  const badgeY = y + STOP.padTop + 11;
  doc.setFillColor(...COLORS.teal);
  doc.circle(x + STOP.badgeX, badgeY, 11, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.white);
  doc.text(String(number), x + STOP.badgeX, badgeY + 3.3, { align: "center" });

  let cursor = y + STOP.padTop;

  if (layout.timeLabel) {
    doc.setFillColor(...COLORS.timePill);
    doc.roundedRect(contentX, cursor, layout.timePillWidth, STOP.timeHeight, 8, 8, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(STOP.timeSize);
    doc.setTextColor(...COLORS.ink);
    doc.text(layout.timeLabel, contentX + 8, cursor + STOP.timeHeight / 2 + 2.8);
    cursor += STOP.timeHeight + STOP.timeGap;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(STOP.nameSize);
  doc.setTextColor(...COLORS.ink);
  layout.nameLines.forEach((line, index) => {
    doc.text(line, contentX, cursor + 10.8 + index * STOP.nameLineHeight);
  });
  cursor += layout.nameLines.length * STOP.nameLineHeight;

  if (layout.whyLines.length) {
    cursor += STOP.whyGap;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(STOP.whySize);
    doc.setTextColor(...COLORS.body);
    layout.whyLines.forEach((line, index) => {
      doc.text(line, contentX, cursor + 10.2 + index * STOP.whyLineHeight);
    });
    cursor += layout.whyLines.length * STOP.whyLineHeight;
  }

  if (layout.url) {
    cursor += STOP.linkGap;
    const linkText = "Open in Google Maps";
    const baseline = cursor + 8.2;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(STOP.linkSize);
    doc.setTextColor(...COLORS.teal);
    doc.text(linkText, contentX, baseline);
    const linkWidth = doc.getTextWidth(linkText);
    doc.setDrawColor(...COLORS.teal);
    doc.setLineWidth(0.6);
    doc.line(contentX, baseline + 1.8, contentX + linkWidth, baseline + 1.8);
    doc.link(contentX - 2, baseline - 8, linkWidth + 4, 12, { url: layout.url });
  }

  return y + layout.height;
}

function drawEmptyDay(doc, y) {
  const height = 52;
  doc.setFillColor(...COLORS.card);
  doc.setDrawColor(...COLORS.line);
  doc.setLineWidth(0.75);
  doc.roundedRect(PAGE.margin, y, CONTENT_WIDTH, height, 10, 10, "FD");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.muted);
  doc.text("No stops planned for this day.", PAGE.margin + 20, y + height / 2 + 3.4);
  return y + height;
}

function drawFooters(doc) {
  const pageCount = doc.getNumberOfPages();
  const footerY = PAGE.height - 34;

  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(...COLORS.line);
    doc.setLineWidth(0.75);
    doc.line(PAGE.margin, footerY - 14, PAGE.width - PAGE.margin, footerY - 14);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.muted);
    doc.text("AI Travel Planner", PAGE.margin, footerY);
    doc.text("Verify places and opening hours before you travel.", PAGE.width / 2, footerY, { align: "center" });
    doc.text(`Page ${page} of ${pageCount}`, PAGE.width - PAGE.margin, footerY, { align: "right" });
  }
}

export function itineraryFileName(trip) {
  const title = toPdfText(trip?.title) || "itinerary";
  const slug = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return `${slug || "itinerary"}.pdf`;
}

export function buildItineraryPdf(trip) {
  const { title, days, details } = normalizeTrip(trip);
  const doc = new jsPDF({ unit: "pt", format: "a4", compress: true });
  doc.setProperties({
    title,
    subject: "Travel itinerary",
    author: "AI Travel Planner",
    creator: "AI Travel Planner",
  });

  let y = drawHeader(doc, title, statsLine(days), details);

  const addPage = () => {
    doc.addPage();
    y = drawContinuationHeader(doc, title);
  };

  if (!days.length) {
    y = drawEmptyDay(doc, y);
  }

  days.forEach((day, dayIndex) => {
    const dayNumber = dayIndex + 1;
    const banner = layoutDayBanner(doc, dayNumber, day.theme);
    const firstHeight = day.stops.length ? layoutStop(doc, day.stops[0], 1).height : 52;
    const spaceNeeded = banner.height + 10 + firstHeight;

    if (y + spaceNeeded > CONTENT_BOTTOM) {
      addPage();
    }

    y = drawDayBanner(doc, y, banner);

    if (!day.stops.length) {
      y = drawEmptyDay(doc, y) + 12;
      return;
    }

    day.stops.forEach((stop, stopIndex) => {
      const cardHeight = layoutStop(doc, stop, stopIndex + 1).height;
      if (y + cardHeight > CONTENT_BOTTOM) {
        addPage();
        y = drawDayContinuation(doc, y, dayNumber, day.theme);
      }
      y = drawStop(doc, y, stop, stopIndex + 1) + 8;
    });

    y += 8;
  });

  drawFooters(doc);
  return doc;
}

export function downloadItineraryPdf(trip) {
  const doc = buildItineraryPdf(trip);
  doc.save(itineraryFileName(trip));
}
